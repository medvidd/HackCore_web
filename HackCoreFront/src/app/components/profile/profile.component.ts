import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService, UserProfile } from '../../services/auth.service';
import { SettingsModalComponent } from '../../shared/components/settings-modal/settings-modal.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, SettingsModalComponent], // ПІДКЛЮЧАЄМО МОДАЛКУ
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  userProfile: UserProfile | null = null;
  isLoading = true;

  isSettingsModalOpen = false;

  // Мокові хакатони залишаються
  filter: 'All' | 'Organizer' | 'Participant' = 'All';
  mockHackathons: any[] = [ /* ... ваш моковий масив хакатонів залишається без змін ... */ ];

  constructor(private router: Router, private authService: AuthService) {}

  ngOnInit() {
    this.loadProfile();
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
        // Якщо не авторизований або помилка токена - викидаємо на логін
        this.authService.logout();
      }
    });
  }

  // Helper для ініціалів
  getInitials(): string {
    if (!this.userProfile) return '';
    return `${this.userProfile.firstName.charAt(0)}${this.userProfile.lastName.charAt(0)}`.toUpperCase();
  }

  get filteredHackathons(): any[] {
    if (this.filter === 'All') return this.mockHackathons;
    return this.mockHackathons.filter(h => h.role === this.filter);
  }

  get organizerCount(): number {
    return this.mockHackathons.filter(h => h.role === 'Organizer').length;
  }

  get participantCount(): number {
    return this.mockHackathons.filter(h => h.role === 'Participant').length;
  }

  setFilter(newFilter: 'All' | 'Organizer' | 'Participant') {
    this.filter = newFilter;
  }

  openSettings() {
    this.isSettingsModalOpen = true;
  }

  closeSettings() {
    this.isSettingsModalOpen = false;
  }

  onProfileUpdated() {
    this.loadProfile();
  }

  logout() {
    this.authService.logout();
  }
}
