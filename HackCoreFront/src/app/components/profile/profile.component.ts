import { Component, OnInit, signal, computed, OnDestroy } from '@angular/core';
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

export interface ConfirmConfig {
  type: 'delete' | 'leave';
  hackathonId: string;
  hackathonName: string;
}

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
  isCreateModalOpen   = false;
  isEnterModalOpen    = false;
  isDetailModalOpen   = false;
  selectedHackathonId: string | null = null;

  // Модальне вікно для системних повідомлень (кік, видалення)
  systemModalVisible = false;
  systemMessage = '';

  private hackUpdatedSub!: Subscription;
  private hackDeletedSub!: Subscription;

  filter = signal<'All' | 'Organizer' | 'Participant'>('All');
  myHackathons = signal<HackathonCard[]>([]);

  organizerCount   = computed(() => this.myHackathons().filter(h => h.role === 'Organizer').length);
  participantCount = computed(() => this.myHackathons().filter(h => h.role === 'Participant').length);

  filteredHackathons = computed(() => {
    const f = this.filter();
    const h = this.myHackathons();
    return f === 'All' ? h : h.filter(x => x.role === f);
  });

  constructor(
    private router: Router,
    private authService: AuthService,
    private hackathonService: HackathonService,
    private signalRService: SignalrService,
  ) {
    // Перевіряємо, чи не перекинули нас сюди з помилкою (наприклад, з воркспейсу)
    const nav = this.router.getCurrentNavigation();
    const state = nav?.extras.state as { kickedMessage?: string };
    if (state && state.kickedMessage) {
      this.systemMessage = state.kickedMessage;
      this.systemModalVisible = true;
    }
  }

  ngOnInit() {
    this.loadProfile();
    this.loadHackathons();
    this.signalRService.startConnection();

    this.hackUpdatedSub = this.signalRService.hackathonUpdated$.subscribe((hackId: string) => {
      this.loadHackathons();
    });

    this.hackDeletedSub = this.signalRService.hackathonDeleted$.subscribe((hackId: string) => {
      if (this.isDetailModalOpen && this.selectedHackathonId === hackId) {
        this.closeDetailModal();
        // Замінили стандартний браузерний alert на красиву модалку
        this.systemMessage = 'This hackathon was just deleted by the organizer.';
        this.systemModalVisible = true;
      }
      this.loadHackathons();
    });
  }

  ngOnDestroy() {
    this.hackUpdatedSub?.unsubscribe();
    this.hackDeletedSub?.unsubscribe();
    this.signalRService.stopConnection();
  }

  loadProfile() {
    this.isLoading = true;
    this.authService.getMyProfile().subscribe({
      next:  (p)    => { this.userProfile = p; this.isLoading = false; },
      error: (_err) => { this.authService.logout(); }
    });
  }

  loadHackathons() {
    this.hackathonService.getMyHackathons().subscribe({
      next:  (d)    => this.myHackathons.set(d),
      error: (_err) => {}
    });
  }

  getInitials(): string {
    if (!this.userProfile) return '';
    return `${this.userProfile.firstName[0]}${this.userProfile.lastName[0]}`.toUpperCase();
  }

  setFilter(f: 'All' | 'Organizer' | 'Participant') { this.filter.set(f); }

  openSettings()  { this.isSettingsModalOpen = true; }
  closeSettings() { this.isSettingsModalOpen = false; }
  onProfileUpdated() { this.loadProfile(); }

  openCreateModal()  { this.isCreateModalOpen = true; }
  closeCreateModal() { this.isCreateModalOpen = false; }

  onHackathonCreated() {
    this.closeCreateModal();
    this.loadHackathons();
  }

  openEnterModal()  { this.isEnterModalOpen = true; }
  closeEnterModal() { this.isEnterModalOpen = false; }

  onHackathonJoined() {
    this.closeEnterModal();
    this.loadHackathons();
  }

  openDetailModal(hackId: string) {
    this.selectedHackathonId = hackId;
    this.isDetailModalOpen   = true;
  }

  closeDetailModal(needsRefresh = false) {
    this.isDetailModalOpen   = false;
    this.selectedHackathonId = null;
    if (needsRefresh) this.loadHackathons();
  }

  logout() { this.authService.logout(); }

  closeSystemModal() {
    this.systemModalVisible = false;
    this.systemMessage = '';
  }
}
