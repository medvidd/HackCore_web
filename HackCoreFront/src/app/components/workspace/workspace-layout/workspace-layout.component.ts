import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subscription, interval } from 'rxjs';
import { HackathonService, HackathonDetail } from '../../../services/hackathon.service';
import { TimerStateService, TimerStatus } from '../../../services/timer-state.service';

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

  timerStatus: TimerStatus = 'WAITING';
  timerValue: string = '00:00:00';

  notificationCount: number = 3;

  private timerSubscription?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private hackathonService: HackathonService,
    private timerService: TimerStateService,
  ) {}

  ngOnInit(): void {
    // Обертаємо в setTimeout, щоб уникнути помилки NG0100
    this.timerService.status$.subscribe(status => {
      setTimeout(() => {
        this.timerStatus = status;
      });
    });

    this.timerService.display$.subscribe(display => {
      setTimeout(() => {
        this.timerValue = display;
      });
    });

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

        const textOnTheme = this.getContrastColor(this.themeColor);
        document.documentElement.style.setProperty('--text-on-theme', textOnTheme);

        // Використовуємо displayRole з бекенду ('Organizer' або 'Participant')
        this.userRole = detail.displayRole === 'Organizer' ? 'organizer' : 'participant';

        // 1. Визначаємо початковий статус у форматі нашого сервісу (TimerStatus)
        let initialStatus: TimerStatus = 'WAITING';

        if (detail.status === 'In Progress') {
          initialStatus = 'RUNNING';
        } else if (detail.status === 'Completed') {
          initialStatus = 'FINISHED';
        }

        this.timerService.initializeTimer(detail.totalMinutes * 60, initialStatus);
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

  private formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  private getContrastColor(hexColor: string): string {
    // Видаляємо # якщо є
    const hex = hexColor.replace('#', '');
    // Перетворюємо у RGB
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    // Формула яскравості (YIQ)
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;

    // Якщо колір світлий (>= 128), текст має бути темним. Якщо темний - світлим.
    return (yiq >= 128) ? '#0D0D12' : '#FFFFFF';
  }
}
