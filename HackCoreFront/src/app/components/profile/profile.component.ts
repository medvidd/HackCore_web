import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService, UserProfile } from '../../services/auth.service';
import { HackathonService, HackathonCard } from '../../services/hackathon.service';
import { SettingsModalComponent } from '../../shared/components/settings-modal/settings-modal.component';
import { CreateHackathonModalComponent } from '../../shared/components/create-hackathon-modal/create-hackathon-modal.component';
import { EnterHackathonModalComponent } from '../../shared/components/enter-hackathon-modal/enter-hackathon-modal.component';
import { HackathonDetailModalComponent } from '../../shared/components/hackathon-detail-modal/hackathon-detail-modal.component';


@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    SettingsModalComponent,
    CreateHackathonModalComponent,
    EnterHackathonModalComponent,
    HackathonDetailModalComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  userProfile: UserProfile | null = null;
  isLoading = true;

  isSettingsModalOpen = false;
  isCreateModalOpen = false;
  isEnterModalOpen = false;

  // Змінні для модалки деталей хакатону
  isDetailModalOpen = false;
  selectedHackathonId: string | null = null;

  filter: 'All' | 'Organizer' | 'Participant' = 'All';

  myHackathons: HackathonCard[] = [];

  constructor(
    private router: Router,
    private authService: AuthService,
    private hackathonService: HackathonService // ІНЖЕКЦІЯ СЕРВІСУ
  ) {}

  ngOnInit() {
    this.loadProfile();
    this.loadHackathons();
  }

  loadProfile() {
    this.isLoading = true;
    this.authService.getMyProfile().subscribe({
      next: (profile) => {
        this.userProfile = profile;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading profile:', err);
        this.authService.logout();
      }
    });
  }

  loadHackathons() {
    this.hackathonService.getMyHackathons().subscribe({
      next: (data) => {
        this.myHackathons = data;
      },
      error: (err) => console.error('Failed to load hackathons', err)
    });
  }

  getInitials(): string {
    if (!this.userProfile) return '';
    return `${this.userProfile.firstName.charAt(0)}${this.userProfile.lastName.charAt(0)}`.toUpperCase();
  }

  get filteredHackathons(): HackathonCard[] {
    if (this.filter === 'All') return this.myHackathons;
    if (this.filter === 'Organizer') return this.myHackathons.filter(h => h.role === 'Admin' || h.role === 'Manager');
    return this.myHackathons.filter(h => h.role === 'Participant');
  }

  get organizerCount(): number {
    return this.myHackathons.filter(h => h.role === 'Admin' || h.role === 'Manager').length;
  }

  get participantCount(): number {
    return this.myHackathons.filter(h => h.role === 'Participant').length;
  }

  setFilter(newFilter: 'All' | 'Organizer' | 'Participant') {
    this.filter = newFilter;
  }

  // --- Керування модалками ---

  openSettings() { this.isSettingsModalOpen = true; }
  closeSettings() { this.isSettingsModalOpen = false; }
  onProfileUpdated() { this.loadProfile(); }

  openCreateModal() { this.isCreateModalOpen = true; }
  closeCreateModal() { this.isCreateModalOpen = false; }

  onCreateHackathon(formData: any) {
    this.hackathonService.createHackathon(formData).subscribe({
      next: (res) => {
        console.log('Created!', res);
        this.closeCreateModal();
        this.loadHackathons();
      },
      error: (err) => console.error(err)
    });
  }

  openEnterModal() { this.isEnterModalOpen = true; }
  closeEnterModal() { this.isEnterModalOpen = false; }

  onJoinHackathon(joinCode: string) {
    this.hackathonService.enterHackathon(joinCode).subscribe({
      next: (res) => {
        console.log('Joined!', res);
        this.closeEnterModal();
        this.loadHackathons(); // Оновлюємо список
      },
      error: (err) => {
        console.error(err);
        alert(err.error?.message || 'Invalid Join Code');
      }
    });
  }

  openDetailModal(hackId: string) {
    this.selectedHackathonId = hackId;
    this.isDetailModalOpen = true;
  }
  closeDetailModal(needsRefresh: boolean = false) {
    this.isDetailModalOpen = false;
    this.selectedHackathonId = null;
    if (needsRefresh) {
      this.loadHackathons();
    }
  }

  logout() {
    this.authService.logout();
  }
}
