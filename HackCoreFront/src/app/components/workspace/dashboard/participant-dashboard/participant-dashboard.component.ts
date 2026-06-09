import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { ParticipantDashboardService, ParticipantDashboardDto } from '../../../../services/participant-dashboard.service';
import { SignalrService } from '../../../../services/signalr.service';

@Component({
  selector: 'app-participant-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './participant-dashboard.component.html',
  styleUrls: ['./participant-dashboard.component.scss']
})
export class ParticipantDashboardComponent implements OnInit, OnDestroy {

  hackathonId!: string;

  // Головний об'єкт стану Дашборду (замінює мок-дані)
  state: ParticipantDashboardDto | null = null;

  // Поле для вводу лінки на кваліфікацію
  qualificationLinkInput: string = '';

  timeRemaining: string = '00:00:00';
  private timerInterval: any;
  private destroy$ = new Subject<void>(); // Для відписки від SignalR при знищенні компонента

  constructor(
    private dashboardService: ParticipantDashboardService,
    private signalR: SignalrService,
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    // Отримуємо hackathonId з URL (з поточного або батьківського роута)
    this.route.parent?.paramMap.subscribe(params => {
      const id = params.get('id') || params.get('hackathonId');
      if (id) {
        this.hackathonId = id;
        this.loadDashboard();
        this.setupSignalR();
      }
    });

    // Запускаємо єдиний інтервал для всіх таймерів на сторінці
    this.startTimerLogic();
  }

  ngOnDestroy(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);

    // Відписуємось від усіх SignalR подій
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── ЗАВАНТАЖЕННЯ ДАНИХ ТА SIGNALR ───────────────────────────────────────

  loadDashboard(): void {
    if (!this.hackathonId) return;

    this.dashboardService.getDashboardState(this.hackathonId).subscribe({
      next: (data) => {
        this.state = data;
        // Якщо лінка вже збережена в БД, заповнюємо інпут для відображення
        if (data.qualificationLink) {
          this.qualificationLinkInput = data.qualificationLink;
        }
      },
      error: (err) => console.error('Failed to load dashboard state:', err)
    });
  }

  private setupSignalR(): void {
    // Функція-хелпер: просто перезавантажує Дашборд при будь-якій зміні
    const reload = () => this.loadDashboard();

    // Підписуємось на події. takeUntil(this.destroy$) запобігає витоку пам'яті
    this.signalR.dashboardStateChanged$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.teamStatusUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.participantCheckInUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.timerUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.newAnnouncement$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.scheduleUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);

    // Зміни в робочій зоні (впливають на прогрес-бар та актуальні завдання)
    this.signalR.workspaceTaskCreated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.workspaceTaskUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.workspaceTaskDeleted$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.workspaceTasksReordered$.pipe(takeUntil(this.destroy$)).subscribe(reload);

    // Зміни в командах (якщо користувача прийняли в команду — переходимо на Стадію 2)
    this.signalR.hubTeamMemberJoined$.pipe(takeUntil(this.destroy$)).subscribe(reload);
    this.signalR.hubTeamsListUpdated$.pipe(takeUntil(this.destroy$)).subscribe(reload);
  }

  // ─── ДІЇ КОРИСТУВАЧА ───────────────────────────────────────────────────

  handleQualificationSubmit(): void {
    if (!this.qualificationLinkInput.trim()) return;

    this.dashboardService.submitQualification(this.hackathonId, this.qualificationLinkInput).subscribe({
      next: () => {
        // Миттєво перемикаємо стан локально, поки чекаємо оновлення через SignalR
        if (this.state) {
          this.state.qualificationSubmitted = true;
          this.state.qualificationLink = this.qualificationLinkInput;
        }
        this.loadDashboard();
      },
      error: (err) => console.error('Error submitting qualification:', err)
    });
  }

  // ─── ТАЙМЕРИ ТА ФОРМАТУВАННЯ ───────────────────────────────────────────

  startTimerLogic(): void {
    this.timerInterval = setInterval(() => {
      // Головний таймер хакатону (Стадія 4)
      if (this.state?.currentStage === 4 && this.state.timerEndTime && this.state.isTimerRunning) {

        const now = new Date().getTime();
        // Додаємо 'Z', щоб браузер точно розумів, що це UTC час з бекенду
        const endString = this.state.timerEndTime.endsWith('Z') ? this.state.timerEndTime : `${this.state.timerEndTime}Z`;
        const end = new Date(endString).getTime();

        const distance = end - now;

        if (distance <= 0) {
          this.timeRemaining = '00:00:00';
        } else {
          const hours = Math.floor(distance / (1000 * 60 * 60));
          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);
          this.timeRemaining =
            `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }
      }
    }, 1000);
  }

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

  // ─── GETTERS ДЛЯ HTML ──────────────────────────────────────────────────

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
    const total = prog.todo + prog.inProgress + prog.done + prog.dropped;
    return total > 0 ? Math.round((prog.done / total) * 100) : 0;
  }
}
