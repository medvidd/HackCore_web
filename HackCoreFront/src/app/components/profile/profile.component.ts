import {Component, OnInit, signal, computed, OnDestroy} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService, UserProfile } from '../../services/auth.service';
import { HackathonService, HackathonCard } from '../../services/hackathon.service';
import { SignalrService } from '../../services/signalr.service';
import { Subscription } from 'rxjs';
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
export class ProfileComponent implements OnInit, OnDestroy {
  userProfile: UserProfile | null = null;
  isLoading = true;

  isSettingsModalOpen = false;
  isCreateModalOpen = false;
  isEnterModalOpen = false;

  // Змінні для модалки деталей хакатону
  isDetailModalOpen = false;
  selectedHackathonId: string | null = null;

  private hackUpdatedSub!: Subscription;
  private hackDeletedSub!: Subscription;

  filter = signal<'All' | 'Organizer' | 'Participant'>('All');
  myHackathons = signal<HackathonCard[]>([]);

  organizerCount = computed(() =>
    this.myHackathons().filter(h => h.role === 'Organizer').length
  );

  participantCount = computed(() =>
    this.myHackathons().filter(h => h.role === 'Participant').length
  );

  filteredHackathons = computed(() => {
    const currentFilter = this.filter();
    const hacks = this.myHackathons();

    if (currentFilter === 'All') return hacks;
    return hacks.filter(h => h.role === currentFilter);
  });

  constructor(
    private router: Router,
    private authService: AuthService,
    private hackathonService: HackathonService,
    private signalRService: SignalrService,
  ) {}

  ngOnInit() {
    this.loadProfile();
    this.loadHackathons();

    this.signalRService.startConnection();

    this.hackUpdatedSub = this.signalRService.hackathonUpdated$.subscribe((hackId: string) => {
      const hasHackathon = this.myHackathons().some(h => h.id === hackId);
      if (hasHackathon) {
        console.log(`[SignalR] Hackathon ${hackId} updated. Reloading data...`);
        this.loadHackathons();
      }
    });

    this.hackDeletedSub = this.signalRService.hackathonDeleted$.subscribe((hackId: string) => {
      const hasHackathon = this.myHackathons().some(h => h.id === hackId);
      if (hasHackathon) {
        console.log(`[SignalR] Hackathon ${hackId} was deleted. Removing...`);

        if (this.isDetailModalOpen && this.selectedHackathonId === hackId) {
          this.closeDetailModal();
          alert('This hackathon was just deleted by the organizer.');
        }

        this.loadHackathons();
      }
    });
  }

  ngOnDestroy() {
    if (this.hackUpdatedSub) this.hackUpdatedSub.unsubscribe();
    if (this.hackDeletedSub) this.hackDeletedSub.unsubscribe();
    this.signalRService.stopConnection();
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
        this.myHackathons.set(data);
      },
      error: (err) => console.error('Failed to load hackathons', err)
    });
  }

  getInitials(): string {
    if (!this.userProfile) return '';
    return `${this.userProfile.firstName.charAt(0)}${this.userProfile.lastName.charAt(0)}`.toUpperCase();
  }

  setFilter(newFilter: 'All' | 'Organizer' | 'Participant') {
    this.filter.set(newFilter);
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
