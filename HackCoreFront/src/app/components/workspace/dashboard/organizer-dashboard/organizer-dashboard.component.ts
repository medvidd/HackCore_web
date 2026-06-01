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

  // Заглушка для Tracks, поки їх немає в бекенд-моделі
  mockTracks = ['AI / ML', 'Web3', 'FinTech'];

  // Мок-дані для статистики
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

  private timerSub?: Subscription;
  private displaySub?: Subscription;

  constructor(
    public timerService: TimerStateService,
    private route: ActivatedRoute,
    private hackathonService: HackathonService
  ) {}

  ngOnInit(): void {
    // 1. Отримуємо ID хакатону з батьківського маршруту (/workspace/:id)
    const hackathonId = this.route.parent?.snapshot.paramMap.get('id');
    if (hackathonId) {
      this.hackathonService.getHackathonDetails(hackathonId).subscribe({
        next: (detail) => this.hackathonDetail = detail,
        error: (err) => console.error('Failed to load hackathon info', err)
      });
    }

    // 2. Підписуємось на таймер
    this.timerSub = this.timerService.status$.subscribe(status => {
      setTimeout(() => this.timerStatus = status);
    });

    this.displaySub = this.timerService.display$.subscribe(display => {
      setTimeout(() => this.timerDisplay = display);
    });
  }

  ngOnDestroy(): void {
    this.timerSub?.unsubscribe();
    this.displaySub?.unsubscribe();
  }

  startTimer() { this.timerService.start(); }
  pauseTimer() { this.timerService.pause(); }
  stopTimer() { this.timerService.stop(); }
  addTime(m: number) { this.timerService.addTime(m); }
}
