import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { HackathonService } from '../../../services/hackathon.service';
import { OrganizerDashboardComponent } from './organizer-dashboard/organizer-dashboard.component';
import { ParticipantDashboardComponent } from './participant-dashboard/participant-dashboard.component';

@Component({
  selector: 'app-dashboard-dispatcher',
  standalone: true,
  imports: [
    CommonModule,
    OrganizerDashboardComponent,
    ParticipantDashboardComponent
  ],
  // Залежно від userRole рендеримо потрібний дашборд
  template: `
    @if (userRole === 'organizer') {
      <app-organizer-dashboard></app-organizer-dashboard>
    } @else if (userRole === 'participant') {
      <app-participant-dashboard></app-participant-dashboard>
    } @else {
      <div class="loading-container">
        <span class="loading-text">Loading workspace dashboard...</span>
      </div>
    }
  `,
  styles: [`
    .loading-container {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 200px;
      font-family: 'Space Mono', monospace;
      color: #8B92A5;
    }
    .loading-text {
      letter-spacing: 1px;
    }
  `]
})
export class DashboardComponent implements OnInit {
  userRole: 'organizer' | 'participant' | null = null;

  constructor(
    private route: ActivatedRoute,
    private hackathonService: HackathonService
  ) {}

  ngOnInit(): void {
    // В Angular дочірні маршрути не бачать параметри батьківського маршруту напрямую.
    // Тому використовуємо `.parent`, щоб дістати `:id` хакатону з URL (/workspace/:id)
    const hackathonId = this.route.parent?.snapshot.paramMap.get('id');

    if (hackathonId) {
      this.hackathonService.getHackathonDetails(hackathonId).subscribe({
        next: (detail) => {
          // Чітко визначаємо роль на основі displayRole з вашого сервісу
          this.userRole = detail.displayRole === 'Organizer' ? 'organizer' : 'participant';
        },
        error: (err) => {
          console.error('Failed to resolve user role for dispatcher', err);
        }
      });
    }
  }
}
