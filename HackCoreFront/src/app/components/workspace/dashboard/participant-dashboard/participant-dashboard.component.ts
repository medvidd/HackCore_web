import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { ParticipantDashboardService, ParticipantDashboardDto } from '../../../../services/participant-dashboard.service';
import { SignalrService } from '../../../../services/signalr.service';
// Додаємо TimerStatus в імпорт
import { TimerStateService, TimerStatus } from '../../../../services/timer-state.service';
import { HackathonService } from '../../../../services/hackathon.service';

@Component({
  selector: 'app-participant-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './participant-dashboard.component.html',
  styleUrls: ['./participant-dashboard.component.scss']
})
export class ParticipantDashboardComponent implements OnInit, OnDestroy {

  hackathonId!: string;
  state: ParticipantDashboardDto | null = null;
  qualificationLinkInput: string = '';

  timeRemaining: string = '00:00:00';
  timerStatus: TimerStatus | string = 'WAITING'; // Змінна статусу таймера
  themeColor: string = '#00FF66';

  private destroy$ = new Subject<void>();

  constructor(
    private dashboardService: ParticipantDashboardService,
    private signalR: SignalrService,
    private timerState: TimerStateService,
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer,
    private hackathonService: HackathonService
  ) {}

  ngOnInit(): void {
    this.route.parent?.paramMap.subscribe(params => {
      const id = params.get('id') || params.get('hackathonId');
      if (id) {
        this.hackathonId = id;
        this.loadThemeColor();
        this.loadDashboard();
        this.setupSignalR();
      }
    });

    // Підписка на час
    this.timerState.display$.pipe(takeUntil(this.destroy$)).subscribe(time => {
      this.timeRemaining = time;
    });

    // Підписка на статус (RUNNING, PAUSED, WAITING)
    this.timerState.status$.pipe(takeUntil(this.destroy$)).subscribe(status => {
      this.timerStatus = status;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadThemeColor(): void {
    this.hackathonService.getHackathonDetails(this.hackathonId).subscribe({
      next: (details: any) => {
        if (details && details.themeColorHex) {
          this.themeColor = details.themeColorHex;
        }
      },
      error: (err) => console.error('Failed to load theme color', err)
    });
  }

  // ─── ЗАВАНТАЖЕННЯ ДАНИХ ТА SIGNALR ───────────────────────────────────────

  loadDashboard(): void {
    if (!this.hackathonId) return;

    this.dashboardService.getDashboardState(this.hackathonId).subscribe({
      next: (data: any) => {
        if (data.teamProgress) {
          data.teamProgress.todo = data.teamProgress.todo ?? data.teamProgress.toDo ?? 0;
          data.teamProgress.inProgress = data.teamProgress.inProgress ?? 0;
          data.teamProgress.done = data.teamProgress.done ?? 0;
          data.teamProgress.dropped = data.teamProgress.dropped ?? 0;
        }

        this.state = data as ParticipantDashboardDto;

        if (this.state.qualificationLink) {
          this.qualificationLinkInput = this.state.qualificationLink;
        }
      },
      error: (err) => console.error('Failed to load dashboard state:', err)
    });
  }

  private setupSignalR(): void {
    const reload = () => this.loadDashboard();

    this.signalR.dashboardStateChanged$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.teamStatusUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.participantCheckInUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.timerUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.newAnnouncement$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.scheduleUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.workspaceTaskCreated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.workspaceTaskUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.workspaceTaskDeleted$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.workspaceTasksReordered$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.hubTeamMemberJoined$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.hubTeamsListUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
  }

  // ─── ДІЇ КОРИСТУВАЧА ───────────────────────────────────────────────────

  handleQualificationSubmit(): void {
    if (!this.qualificationLinkInput.trim()) return;

    this.dashboardService.submitQualification(this.hackathonId, this.qualificationLinkInput).subscribe({
      next: () => {
        if (this.state) {
          this.state.qualificationSubmitted = true;
          this.state.qualificationLink = this.qualificationLinkInput;
        }
        this.loadDashboard();
      },
      error: (err) => console.error('Error submitting qualification:', err)
    });
  }

  // ─── ФОРМАТУВАННЯ ДЛЯ HTML ───────────────────────────────────────────

  getTimeUntilDeadline(): string {
    if (!this.state?.qualificationDeadline) return 'No deadline set';

    const now = new Date().getTime();
    const endString = this.state.qualificationDeadline.endsWith('Z') ? this.state.qualificationDeadline : `${this.state.qualificationDeadline}Z`;
    const deadline = new Date(endString).getTime();
    const distance = deadline - now;

    if (distance < 0) return 'Expired';

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days}d ${hours}h remaining`;
    return `${hours}h remaining`;
  }

  getTimeUntilEvent(): string {
    if (!this.state?.nextEvent?.time) return 'No upcoming events';

    const now = new Date().getTime();
    const endString = this.state.nextEvent.time.endsWith('Z') ? this.state.nextEvent.time : `${this.state.nextEvent.time}Z`;
    const eventTime = new Date(endString).getTime();
    const distance = eventTime - now;

    if (distance < 0) return 'Now';

    const hours = Math.floor(distance / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) return `In ${hours}h ${minutes}m`;
    return `In ${minutes}m`;
  }

  get parsedGuidelines(): SafeHtml {
    if (!this.state?.qualificationGuidelines) return '';

    let html = this.state.qualificationGuidelines
      .replace(/^# (.*$)/gim, '<h1 class="md-h1">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="md-h2">$1</h2>')
      .replace(/^\- (.*$)/gim, '<li class="md-li">$1</li>');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  get completionPercentage(): number {
    if (!this.state?.teamProgress) return 0;
    const prog = this.state.teamProgress;
    const totalActiveScope = prog.todo + prog.inProgress + prog.done;
    return totalActiveScope > 0 ? Math.round((prog.done / totalActiveScope) * 100) : 0;
  }
}
