import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TimerStateService, TimerStatus } from '../../../../services/timer-state.service'; // Ваш шлях

@Component({
  selector: 'app-organizer-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './organizer-dashboard.component.html', // <-- Крапка і правильна назва
  styleUrls: ['./organizer-dashboard.component.scss']  // <-- Крапка і правильна назва
})
export class OrganizerDashboardComponent implements OnInit {
  timerStatus: TimerStatus = 'WAITING';
  timerDisplay: string = '00:00:00';

  // Мок-дані для статистики залишаються без змін...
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

  constructor(public timerService: TimerStateService) {}

  ngOnInit(): void {
    this.timerService.status$.subscribe(status => {
      setTimeout(() => {
        this.timerStatus = status;
      });
    });

    this.timerService.display$.subscribe(display => {
      setTimeout(() => {
        this.timerDisplay = display;
      });
    });
  }

  // Викликаємо методи сервісу
  startTimer() { this.timerService.start(); }
  pauseTimer() { this.timerService.pause(); }
  stopTimer() { this.timerService.stop(); }
  addTime(m: number) { this.timerService.addTime(m); }
}
