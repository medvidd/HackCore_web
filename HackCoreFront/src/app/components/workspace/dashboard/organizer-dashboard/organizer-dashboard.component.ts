import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subscription, forkJoin } from 'rxjs';

import { TimerStateService, TimerStatus } from '../../../../services/timer-state.service';
import { HackathonService, HackathonDetail } from '../../../../services/hackathon.service';
import { TeamManagementService } from '../../../../services/team-management.service';
import { TracksScheduleService, TrackDto, ScheduleEventDto } from '../../../../services/tracks-schedule.service';
import { HelpDeskService, HelpRequestDto } from '../../../../services/help-desk.service';
import { SignalrService } from '../../../../services/signalr.service';

@Component({
  selector: 'app-organizer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './organizer-dashboard.component.html',
  styleUrls: ['./organizer-dashboard.component.scss']
})
export class OrganizerDashboardComponent implements OnInit, OnDestroy {
  timerStatus: TimerStatus = 'WAITING';
  timerDisplay: string = '00:00:00';

  hackathonDetail: HackathonDetail | null = null;
  private hackathonId: string | null = null;

  // Динамічні дані замість mock
  tracks: TrackDto[] = [];

  approvedTeams = { current: 0, total: 0 };
  onLocation = { current: 0, total: 0 };
  organizersTotal = 0; // Загальна кількість організаторів

  schedule: any[] = [];
  helpRequests: HelpRequestDto[] = [];

  isActionPending = false;
  private subs: Subscription[] = [];

  constructor(
    public timerService: TimerStateService,
    private route: ActivatedRoute,
    private hackathonService: HackathonService,
    private teamService: TeamManagementService,
    private trackScheduleService: TracksScheduleService,
    private helpDeskService: HelpDeskService,
    private signalR: SignalrService
  ) {}

  ngOnInit(): void {
    this.hackathonId = this.route.parent?.snapshot.paramMap.get('id') ?? null;

    if (this.hackathonId) {
      this.loadHackathonDetail();
      this.loadDashboardData();
      this.setupSignalR();
    }

    this.subs.push(
      this.timerService.status$.subscribe(status => setTimeout(() => this.timerStatus = status)),
      this.timerService.display$.subscribe(display => setTimeout(() => this.timerDisplay = display))
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  // ─── ЗАВАНТАЖЕННЯ ДАНИХ ──────────────────────────────────────────────────

  private loadHackathonDetail(): void {
    this.hackathonService.getHackathonDetails(this.hackathonId!).subscribe({
      next: (detail) => this.hackathonDetail = detail,
      error: (err) => console.error('Failed to load hackathon info', err)
    });
  }

  private loadDashboardData(): void {
    if (!this.hackathonId) return;

    // 1. Статистика команд та учасників на локації
    this.teamService.getPeopleAndTeams(this.hackathonId).subscribe(res => {
      const totalTeams = res.teams.length;
      const approved = res.teams.filter(t => t.status === 'approved').length;
      this.approvedTeams = { current: approved, total: totalTeams };

      let totalParticipants = 0;
      let checkedIn = 0;
      res.teams.forEach(t => {
        totalParticipants += t.membersCount;
        checkedIn += t.checkedInCount;
      });
      this.onLocation = { current: checkedIn, total: totalParticipants };
    });

    // 2. Треки
    this.trackScheduleService.getTracks(this.hackathonId).subscribe(tracks => {
      this.tracks = tracks;
    });

    // 3. Розклад (форматуємо для UI)
    this.trackScheduleService.getSchedule(this.hackathonId).subscribe(events => {
      this.schedule = this.formatScheduleForUI(events);
    });

    // 4. Запити про допомогу (тільки не вирішені)
    // 4. Запити про допомогу (Підписуємося на реактивний кеш сервісу!)
    this.helpDeskService.fetchRequests(this.hackathonId).subscribe(); // Тільки тригеримо завантаження з бекенду
    this.subs.push(
      this.helpDeskService.requests$.subscribe(requests => {
        // Миттєво оновлюється на Дашборді, якщо тікет вирішено у вкладці Help Desk
        this.helpRequests = requests.filter(r => !r.isResolved).slice(0, 5);
      })
    );

    // 5. Організатори
    this.hackathonService.getCrewMembers(this.hackathonId).subscribe(crew => {
      this.organizersTotal = crew.length;
    });
  }

  // ─── SIGNALR СИНХРОНІЗАЦІЯ ───────────────────────────────────────────────

  private setupSignalR(): void {
    const reload = () => this.loadDashboardData();

    // Підписуємось на події, які впливають на дані дашборда
    this.subs.push(
      this.signalR.teamStatusUpdated$.subscribe(reload),
      this.signalR.participantCheckInUpdated$.subscribe(reload),
      this.signalR.tracksUpdated$.subscribe(reload),
      this.signalR.scheduleUpdated$.subscribe(reload),
      this.signalR.newHelpRequest$.subscribe(reload),
      this.signalR.helpRequestResolved$.subscribe(reload),
      this.signalR.hubTeamsListUpdated$.subscribe(reload)
    );
  }

  // ─── ДОПОМІЖНІ МЕТОДИ ФОРМАТУВАННЯ ─────────────────────────────────────

  private formatScheduleForUI(events: ScheduleEventDto[]): any[] {
    const now = new Date().getTime();
    return events.map(e => {
      const startString = e.startTime.endsWith('Z') ? e.startTime : `${e.startTime}Z`;
      const endString = e.endTime.endsWith('Z') ? e.endTime : `${e.endTime}Z`;
      const start = new Date(startString);
      const end = new Date(endString);

      let status = '';
      if (now >= start.getTime() && now <= end.getTime()) {
        status = 'NOW';
      } else if (start.getTime() > now) {
        status = 'UP NEXT';
      } else {
        status = 'PAST';
      }

      const timeStr = `${start.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - ${end.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;

      return {
        status,
        title: e.title,
        time: timeStr,
        rawStart: start.getTime()
      };
    }).filter(e => e.status !== 'PAST') // Показуємо тільки поточні та майбутні
      .sort((a, b) => a.rawStart - b.rawStart)
      .slice(0, 3); // Показуємо найближчі 3 події
  }

  getTimeAgo(dateString: string): string {
    const dateStr = dateString.endsWith('Z') ? dateString : `${dateString}Z`;
    const seconds = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 1000);

    let interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return "just now";
  }

  // ─── КОМАНДИ ТАЙМЕРА (Залишаються без змін) ────────────────────────────

  startTimer(): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendStart(this.hackathonId).subscribe({
      next: (payload) => { this.timerService.syncFromServer(payload); this.isActionPending = false; },
      error: (err) => { console.error(err); this.isActionPending = false; }
    });
  }

  pauseTimer(): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendPause(this.hackathonId).subscribe({
      next: (payload) => { this.timerService.syncFromServer(payload); this.isActionPending = false; },
      error: (err) => { console.error(err); this.isActionPending = false; }
    });
  }

  stopTimer(): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendStop(this.hackathonId).subscribe({
      next: (payload) => { this.timerService.syncFromServer(payload); this.isActionPending = false; },
      error: (err) => { console.error(err); this.isActionPending = false; }
    });
  }

  addTime(minutes: number): void {
    if (!this.hackathonId || this.isActionPending) return;
    this.isActionPending = true;
    this.timerService.sendAddTime(this.hackathonId, minutes).subscribe({
      next: (payload) => { this.timerService.syncFromServer(payload); this.isActionPending = false; },
      error: (err) => { console.error(err); this.isActionPending = false; }
    });
  }
}
