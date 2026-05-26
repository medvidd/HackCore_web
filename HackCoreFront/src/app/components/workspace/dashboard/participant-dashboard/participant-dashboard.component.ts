import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TimerStateService } from '../../../../services/timer-state.service';

@Component({
  selector: 'app-participant-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="participant-dashboard">
      <header class="welcome-box">
        <h2>Participant Dashboard</h2>
        <p class="status-info">Current Hackathon Status: <span class="accent">{{ timerStatus }}</span></p>
        <p class="timer-sync">Time Remaining: <span class="accent-timer">{{ timerValue }}</span></p>
      </header>

      <div class="stages-placeholder">
        <p class="font-space-mono">> Team formation and check-in status modules tracking active...</p>
      </div>
    </div>
  `,
  styles: [`
    .participant-dashboard {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .welcome-box {
      background: #1A1A24;
      padding: 32px;
      border-radius: 16px;
      border: 1px solid rgba(139, 146, 165, 0.15);

      h2 { font-family: 'Orbitron', sans-serif; color: #FFF; margin-bottom: 12px; }
      p { font-family: 'Space Mono', monospace; color: #8B92A5; font-size: 14px; }
      .accent { color: var(--theme-color); font-weight: 700; }
      .accent-timer { color: #FFF; font-weight: 700; font-size: 18px; }
    }
    .stages-placeholder {
      background: #0D0D12;
      border: 1px dashed rgba(139, 146, 165, 0.3);
      padding: 40px;
      border-radius: 12px;
      color: #8B92A5;
    }
  `]
})
export class ParticipantDashboardComponent implements OnInit {
  timerStatus: string = 'WAITING';
  timerValue: string = '00:00:00';

  constructor(private timerService: TimerStateService) {}

  ngOnInit(): void {
    // Учасник так само синхронно слухає глобальний таймер, який запустив Організатор
    this.timerService.status$.subscribe(status => {
      setTimeout(() => this.timerStatus = status);
    });
    this.timerService.display$.subscribe(display => {
      setTimeout(() => this.timerValue = display);
    });
  }
}
