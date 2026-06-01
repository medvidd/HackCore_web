import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { TimerStateService, TimerStatus } from '../../../../services/timer-state.service';
import { HackathonService, HackathonDetail } from '../../../../services/hackathon.service';

@Component({
  selector: 'app-organizer-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './organizer-dashboard.component.html',
  styleUrls: ['./organizer-dashboard.component.scss']
})
export class OrganizerDashboardComponent implements OnInit, OnDestroy {
  timerStatus: TimerStatus = 'WAITING';
  timerDisplay: string = '00:00:00';

  hackathonDetail: HackathonDetail | null = null;

  // ID хакатону — потрібен для HTTP-команд таймера
  private hackathonId: string | null = null;

  mockTracks = ['AI / ML', 'Web3', 'FinTech'];

  approvedTeams = { current: 28, total: 30 };
  onLocation = { current: 95, total: 120 };
  organizersOnline = 4;
  schedule = [
    { status: 'NOW', title: 'Opening Ceremony', time: '10:00 AM - 11:00 AM' },
    { status: 'UP NEXT', title: 'Lunch Break', time: '1:00 PM • in 2h 15m' }
  ];
  helpRequests = [
    { teamName: 'Team Alpha', issue: 'WiFi not working in Hall B', timeAgo: '5m ago' }
  ];

  // Стан кнопок — блокуємо під час відправки HTTP-запиту
  isActionPending = false;

  private subs: Subscription[] = [];

  constructor(
    public timerService: TimerStateService,
    private route: ActivatedRoute,
    private hackathonService: HackathonService
  ) {}

  ngOnInit(): void {
    // Отримуємо ID хакатону з батьківського маршруту (/workspace/:id)
    this.hackathonId = this.route.parent?.snapshot.paramMap.get('id') ?? null;

    if (this.hackathonId) {
      this.hackathonService.getHackathonDetails(this.hackathonId).subscribe({
        next: (detail) => this.hackathonDetail = detail,
        error: (err) => console.error('Failed to load hackathon info', err)
      });
    }

    // Підписуємось на стан таймера (синхронізується через WorkspaceLayout → SignalR)
    this.subs.push(
      this.timerService.status$.subscribe(status => {
        setTimeout(() => this.timerStatus = status);
      }),
      this.timerService.display$.subscribe(display => {
        setTimeout(() => this.timerDisplay = display);
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  // ─── Команди таймера ──────────────────────────────────────────────────
  // Кожна команда йде на бекенд.
  // Бекенд зберігає новий стан у БД та розсилає TimerUpdated через SignalR.
  // WorkspaceLayout отримує подію і викликає timerService.syncFromServer() —
  // це оновлює стан одночасно для всіх відкритих вкладок і клієнтів.

  startTimer(): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendStart(this.hackathonId).subscribe({
      next: (payload) => {
        // Відповідь від HTTP теж синхронізує локальний стан організатора одразу,
        // без очікування SignalR-події (SignalR синхронізує інших)
        this.timerService.syncFromServer(payload);
        this.isActionPending = false;
      },
      error: (err) => {
        console.error('Failed to start timer', err);
        this.isActionPending = false;
      }
    });
  }

  pauseTimer(): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendPause(this.hackathonId).subscribe({
      next: (payload) => {
        this.timerService.syncFromServer(payload);
        this.isActionPending = false;
      },
      error: (err) => {
        console.error('Failed to pause timer', err);
        this.isActionPending = false;
      }
    });
  }

  stopTimer(): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendStop(this.hackathonId).subscribe({
      next: (payload) => {
        this.timerService.syncFromServer(payload);
        this.isActionPending = false;
      },
      error: (err) => {
        console.error('Failed to stop timer', err);
        this.isActionPending = false;
      }
    });
  }

  addTime(minutes: number): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendAddTime(this.hackathonId, minutes).subscribe({
      next: (payload) => {
        this.timerService.syncFromServer(payload);
        this.isActionPending = false;
      },
      error: (err) => {
        console.error('Failed to add time', err);
        this.isActionPending = false;
      }
    });
  }
}
