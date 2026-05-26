import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subscription, interval } from 'rxjs';
import { HackathonService, HackathonDetail } from '../../../services/hackathon.service';

@Component({
  selector: 'app-workspace-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './workspace-layout.component.html',
  styleUrls: ['./workspace-layout.component.scss']
})
export class WorkspaceLayoutComponent implements OnInit, OnDestroy {
  hackathonId: string | null = null;
  hackathonName: string = 'Завантаження...';

  themeColor: string = '#00FF66';
  userRole: 'organizer' | 'participant' | null = null;

  // Дані таймера та сповіщень
  timerStatus: 'Awaiting Start' | 'Running' | 'Finished' = 'Awaiting Start';
  timerValue: string = '00:00:00';
  notificationCount: number = 3;

  private timerSubscription?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private hackathonService: HackathonService
  ) {}

  ngOnInit(): void {
    // Отримуємо ID хакатону і відразу робимо запит за даними
    this.route.paramMap.subscribe(params => {
      this.hackathonId = params.get('id');
      if (this.hackathonId) {
        this.loadHackathonData(this.hackathonId);
      }
    });
  }

  loadHackathonData(id: string): void {
    this.hackathonService.getHackathonDetails(id).subscribe({
      next: (detail: HackathonDetail) => {
        this.hackathonName = detail.name;
        this.themeColor = detail.themeColorHex || '#00FF66';

        // Використовуємо displayRole з бекенду ('Organizer' або 'Participant')
        this.userRole = detail.displayRole === 'Organizer' ? 'organizer' : 'participant';

        // Мапимо статус хакатону на статус нашого інтерфейсу
        if (detail.status === 'Upcoming') {
          this.timerStatus = 'Awaiting Start';
        } else if (detail.status === 'In Progress') {
          this.timerStatus = 'Running';
        } else {
          this.timerStatus = 'Finished';
        }

        // Передаємо загальну кількість хвилин (у секундах) для таймера
        this.initTimerLogic(detail.totalMinutes * 60);
      },
      error: (err) => {
        console.error('Помилка при завантаженні даних хакатону', err);
        this.hackathonName = 'Помилка завантаження';
      }
    });
  }

  ngOnDestroy(): void {
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
    }
  }

  initTimerLogic(totalSeconds: number): void {
    // Очищаємо попередню підписку, якщо логіка запускається повторно
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
    }

    if (this.timerStatus === 'Running') {
      // Якщо час не передано або він дорівнює 0, ставимо дефолтні 10 годин як заглушку
      let remainingSeconds = totalSeconds > 0 ? totalSeconds : 36000;
      this.timerValue = this.formatTime(remainingSeconds);

      this.timerSubscription = interval(1000).subscribe(() => {
        if (remainingSeconds > 0) {
          remainingSeconds--;
          this.timerValue = this.formatTime(remainingSeconds);
        } else {
          this.timerStatus = 'Finished';
          this.timerValue = '00:00:00';
          this.timerSubscription?.unsubscribe();
        }
      });
    } else {
      this.timerValue = '00:00:00';
    }
  }

  private formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }
}
