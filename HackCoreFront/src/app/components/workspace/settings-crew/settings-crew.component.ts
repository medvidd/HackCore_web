import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription, Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import {
  HackathonService,
  HackathonUpdateSettingsDto,
  AddCrewMemberDto,
  CrewMemberDto
} from '../../../services/hackathon.service';
import { SignalrService } from '../../../services/signalr.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-settings-crew',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings-crew.component.html',
  styleUrls: ['./settings-crew.component.scss']
})
export class SettingsCrewComponent implements OnInit, OnDestroy {
  hackathonId: string | null = null;
  currentUserId: string | null = null;

  availableColors: string[] = [
    '#00FF66', '#00E5FF', '#FF6B35', '#8B5CF6',
    '#EC4899', '#F59E0B', '#10B981', '#3B82F6'
  ];

  currentUserDetailedRole: string = '';
  get isAdmin(): boolean {
    return this.currentUserDetailedRole === 'Admin';
  }

  originalSettingsString: string = '';
  settings: any = {
    name: '',
    description: '',
    logoUrl: '',
    themeColor: '#00FF66',
    joinCode: '',
    startDate: '',
    endDate: '',
    codingDays: 0,
    maxTeams: 0,
    maxTeamMembers: 0,
    publishResults: false
  };

  crewMembers: CrewMemberDto[] = [];
  newMemberEmail: string = '';

  emailSearch$ = new Subject<string>();
  searchResults: any[] = [];
  isSearching = false;

  isSaving: boolean = false;
  isCopied: boolean = false;

  generalError: string = '';
  generalSuccess: string = '';
  crewError: string = '';
  crewSuccess: string = '';

  private signalrSub!: Subscription;

  constructor(
    private route: ActivatedRoute,
    private hackathonService: HackathonService,
    private signalrService: SignalrService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.hackathonId = this.route.parent?.snapshot.paramMap.get('id') || null;

    this.authService.getMyProfile().subscribe({
      next: (profile) => this.currentUserId = profile.id
    });

    if (this.hackathonId) {
      this.loadAllData();

      this.signalrSub = this.signalrService.hackathonUpdated$.subscribe(updatedId => {
        if (updatedId === this.hackathonId) {
          this.loadAllData();
        }
      });
    }

    this.emailSearch$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(query => {
        if (query.length < 2) return of([]);
        this.isSearching = true;
        return this.hackathonService.searchUsers(query);
      })
    ).subscribe({
      next: (results) => {
        const existingEmails = this.crewMembers.map(m => m.email.toLowerCase());
        this.searchResults = results.filter(u => !existingEmails.includes(u.email.toLowerCase()));
        this.isSearching = false;
      },
      error: () => {
        this.searchResults = [];
        this.isSearching = false;
      }
    });
  }

  ngOnDestroy(): void {
    if (this.signalrSub) {
      this.signalrSub.unsubscribe();
    }
  }

  loadAllData(): void {
    if (!this.hackathonId) return;

    this.hackathonService.getHackathonDetails(this.hackathonId).subscribe({
      next: (detail) => {
        this.currentUserDetailedRole = detail.userRole;

        this.settings = {
          name: detail.name,
          description: detail.description || '',
          logoUrl: detail.logoUrl || '',
          themeColor: detail.themeColorHex,
          joinCode: detail.joinCode,
          startDate: new Date(detail.startDate).toISOString().split('T')[0],
          endDate: new Date(detail.endDate).toISOString().split('T')[0],
          codingDays: detail.allocatedCodingDays,
          maxTeams: detail.maxTeams,
          maxTeamMembers: detail.maxTeamMembers,
          publishResults: detail.areResultsPublished
        };

        this.originalSettingsString = JSON.stringify(this.settings);
        document.documentElement.style.setProperty('--theme-color', this.settings.themeColor);
      }
    });

    this.hackathonService.getCrewMembers(this.hackathonId).subscribe({
      next: (members) => this.crewMembers = members
    });
  }

  get isDirty(): boolean {
    return this.originalSettingsString !== JSON.stringify(this.settings);
  }

  getInitial(firstName: string): string {
    return firstName ? firstName.charAt(0).toUpperCase() : 'U';
  }

  selectColor(color: string): void {
    if (!this.isAdmin) return;
    this.settings.themeColor = color;
    document.documentElement.style.setProperty('--theme-color', color);
  }

  onCustomColorChange(event: Event): void {
    if (!this.isAdmin) return;
    const val = (event.target as HTMLInputElement).value;
    if (val) this.selectColor(val);
  }

  saveSettings(): void {
    this.generalError = '';
    this.generalSuccess = '';

    if (!this.settings.name?.trim()) {
      this.generalError = 'Event Name is required.';
      return;
    }
    if (this.settings.maxTeams < 1 || this.settings.maxTeamMembers < 1) {
      this.generalError = 'Teams and members must be at least 1.';
      return;
    }

    if (!this.isDirty || !this.isAdmin || !this.hackathonId) return;

    this.isSaving = true;

    const updatePayload: HackathonUpdateSettingsDto = {
      name: this.settings.name,
      description: this.settings.description,
      logoUrl: this.settings.logoUrl,
      themeColorHex: this.settings.themeColor,
      startDate: new Date(this.settings.startDate).toISOString(),
      endDate: new Date(this.settings.endDate).toISOString(),
      allocatedCodingDays: this.settings.codingDays,
      allocatedCodingHours: 0,
      maxTeams: this.settings.maxTeams,
      maxTeamMembers: this.settings.maxTeamMembers,
      areResultsPublished: this.settings.publishResults
    };

    this.hackathonService.updateHackathonSettings(this.hackathonId, updatePayload).subscribe({
      next: () => {
        this.isSaving = false;
        this.generalSuccess = 'Settings saved successfully.';
        this.originalSettingsString = JSON.stringify(this.settings);
        this.hackathonService.hackathonSettingsUpdated$.next();

        setTimeout(() => this.generalSuccess = '', 3000);
      },
      error: (err) => {
        this.isSaving = false;
        this.generalError = err.error?.message || 'Error saving settings. Please try again.';
      }
    });
  }

  regenerateCode(): void {
    this.generalError = '';
    if (!this.isAdmin || !this.hackathonId) return;

    if (confirm('Regenerating the code will invalidate the old one. All participants use this code to join. Are you sure?')) {
      this.hackathonService.regenerateJoinCode(this.hackathonId).subscribe({
        next: (res) => {
          this.settings.joinCode = res.joinCode;
          const parsed = JSON.parse(this.originalSettingsString);
          parsed.joinCode = res.joinCode;
          this.originalSettingsString = JSON.stringify(parsed);
          this.generalSuccess = 'Join code regenerated.';
          setTimeout(() => this.generalSuccess = '', 3000);
        },
        error: (err) => this.generalError = err.error?.message || 'Error regenerating code.'
      });
    }
  }

  copyCode(): void {
    if (this.isCopied) return;
    navigator.clipboard.writeText(this.settings.joinCode);
    this.isCopied = true;
    setTimeout(() => this.isCopied = false, 2000);
  }

  onSearchEmail(val: string): void {
    this.emailSearch$.next(val);
  }

  selectUserFromSearch(email: string): void {
    this.newMemberEmail = email;
    this.searchResults = [];
  }

  hideDropdown(): void {
    setTimeout(() => this.searchResults = [], 200);
  }

  addMember(): void {
    this.crewError = '';
    this.crewSuccess = '';

    if (!this.newMemberEmail.trim()) {
      this.crewError = 'Please enter an email address.';
      return;
    }

    if (!this.isAdmin || !this.hackathonId) return;

    const payload: AddCrewMemberDto = {
      email: this.newMemberEmail.trim(),
      role: 'Manager'
    };

    this.hackathonService.addCrewMember(this.hackathonId, payload).subscribe({
      next: () => {
        this.newMemberEmail = '';
        this.searchResults = [];
        this.crewSuccess = 'Member added successfully.';
        this.loadAllData();
        setTimeout(() => this.crewSuccess = '', 3000);
      },
      error: (err) => {
        if (err.status === 404) this.crewError = 'User not found in the system.';
        else this.crewError = err.error?.message || 'Error adding member.';
      }
    });
  }

  removeMember(memberId: string): void {
    this.crewError = '';
    this.crewSuccess = '';

    if (!this.isAdmin || !this.hackathonId || memberId === this.currentUserId) return;

    // ПРИБРАНО confirm(). Видалення відбувається миттєво.
    this.hackathonService.removeCrewMember(this.hackathonId, memberId).subscribe({
      next: () => {
        this.crewMembers = this.crewMembers.filter(m => m.id !== memberId);
        this.crewSuccess = 'Member removed successfully.';
        setTimeout(() => this.crewSuccess = '', 3000);
      },
      error: (err) => this.crewError = err.error?.message || 'Error removing member.'
    });
  }

  changeRole(memberId: string, newRole: string): void {
    this.crewError = '';
    this.crewSuccess = '';

    if (!this.isAdmin || !this.hackathonId || memberId === this.currentUserId) return;

    this.hackathonService.changeCrewMemberRole(this.hackathonId, memberId, newRole).subscribe({
      next: () => {
        const member = this.crewMembers.find(m => m.id === memberId);
        if (member) member.role = newRole;
        this.crewSuccess = 'Role updated successfully.';
        setTimeout(() => this.crewSuccess = '', 3000);
      },
      error: (err) => this.crewError = err.error?.message || 'Error changing role.'
    });
  }
}
