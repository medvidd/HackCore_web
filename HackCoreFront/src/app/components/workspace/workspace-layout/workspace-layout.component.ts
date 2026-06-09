import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { HackathonService, HackathonDetail } from '../../../services/hackathon.service';
import { TimerStateService, TimerStatus } from '../../../services/timer-state.service';
import { SignalrService } from '../../../services/signalr.service';
import { AuthService } from '../../../services/auth.service';
import { HelpDeskService } from '../../../services/help-desk.service';
import { ParticipantDashboardService } from '../../../services/participant-dashboard.service';
import { InfoHelpService } from '../../../services/info-help.service';

@Component({
  selector: 'app-workspace-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './workspace-layout.component.html',
  styleUrls: ['./workspace-layout.component.scss']
})
export class WorkspaceLayoutComponent implements OnInit, OnDestroy {
  hackathonId: string | null = null;
  hackathonName: string = 'Loading...';

  themeColor: string = '#00FF66';
  userRole: 'organizer' | 'participant' | null = null;

  timerStatus: TimerStatus = 'WAITING';
  timerValue: string = '00:00:00';
  notificationCount: number = 3;

  currentStage: number = 1;
  areResultsPublished: boolean = false;

  private currentUserId: string | null = null;
  private subs: Subscription[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private hackathonService: HackathonService,
    public timerService: TimerStateService,
    private signalRService: SignalrService,
    private authService: AuthService,
    private helpDeskService: HelpDeskService,
    private dashboardService: ParticipantDashboardService,
    private infoHelpService: InfoHelpService,
  ) {}

  ngOnInit(): void {
    // 1. Запускаємо SignalR-підключення
    this.signalRService.startConnection();

    // 2. Завантажуємо свій userId для перевірки кік-події
    this.authService.getMyProfile().subscribe({
      next: (profile) => {
        this.currentUserId = profile.id;

        // Підключаємось до персональної групи (з невеличкою затримкою, щоб SignalR встиг стартанути)
        setTimeout(() => {
          this.signalRService.joinUserGroup(profile.id);
        }, 500);
      }
    });

    // 3. Відображаємо стан таймера з сервісу
    this.subs.push(
      this.timerService.status$.subscribe(status => {
        setTimeout(() => { this.timerStatus = status; });
      }),
      this.timerService.display$.subscribe(display => {
        setTimeout(() => { this.timerValue = display; });
      })
    );

    // 4. При зміні :id в маршруті — завантажуємо дані хакатону
    this.subs.push(
      this.route.paramMap.subscribe(params => {
        const newId = params.get('id');

        if (this.hackathonId && this.hackathonId !== newId) {
          this.signalRService.leaveHackathonGroup(this.hackathonId);
        }

        this.hackathonId = newId;

        if (this.hackathonId) {
          this.signalRService.joinHackathonGroup(this.hackathonId);
          this.loadHackathonData(this.hackathonId);
          // ✅ Окремо завантажуємо точний стан таймера через GET
          this.loadTimerState(this.hackathonId);
        }
      })
    );

    // 5. Реакція на зміну налаштувань через внутрішній Subject
    this.subs.push(
      this.hackathonService.hackathonSettingsUpdated$.subscribe(() => {
        if (this.hackathonId) this.loadHackathonData(this.hackathonId, true);
      })
    );

    // 6. SignalR: хакатон оновлено (налаштування, назва тощо)
    this.subs.push(
      this.signalRService.hackathonUpdated$.subscribe((updatedId) => {
        if (updatedId === this.hackathonId) {
          this.loadHackathonData(this.hackathonId!, true);
        }
      })
    );

    // 7. SignalR: хакатон видалено
    this.subs.push(
      this.signalRService.hackathonDeleted$.subscribe((deletedId) => {
        if (deletedId === this.hackathonId) {
          this.redirectAfterRemoval('This hackathon was permanently deleted by the administrator.');
        }
      })
    );

    // 8. SignalR: поточного юзера видалено з хакатону
    this.subs.push(
      this.signalRService.userRemovedFromHackathon$.subscribe(({ hackathonId, userId }) => {
        if (hackathonId === this.hackathonId && userId === this.currentUserId) {
          this.redirectAfterRemoval('You have been removed from this hackathon by an administrator.');
        }
      })
    );

    // 9. ✅ SignalR: оновлення таймера — синхронізуємо всіх клієнтів
    this.subs.push(
      this.signalRService.timerUpdated$.subscribe((payload) => {
        this.timerService.syncFromServer(payload);
      })
    );

    this.subs.push(
      this.helpDeskService.unresolvedCount$.subscribe(count => {
        setTimeout(() => { this.notificationCount = count; });
      })
    );

    this.subs.push(
      this.dashboardService.currentStage$.subscribe(stage => {
        setTimeout(() => { this.currentStage = stage; });
      })
    );

    // 💡 ДОДАНО: Якщо прилетів SignalR сигнал про зміну стану дашборда - "тихо" оновлюємо його
    this.subs.push(
      this.signalRService.dashboardStateChanged$.subscribe(() => {
        if (this.userRole === 'participant' && this.hackathonId) {
          this.dashboardService.getDashboardState(this.hackathonId).subscribe();
        }
      })
    );

    this.subs.push(
      this.helpDeskService.unresolvedCount$.subscribe(count => {
        if (this.userRole === 'organizer') {
          setTimeout(() => { this.notificationCount = count; });
        }
      }),
      this.infoHelpService.unreadCount$.subscribe(count => {
        if (this.userRole === 'participant') {
          setTimeout(() => { this.notificationCount = count; });
        }
      })
    );
  }

  // Завантажує метадані хакатону (назва, тема, роль)
  loadHackathonData(id: string, isUpdate: boolean = false): void {
    this.hackathonService.getHackathonDetails(id).subscribe({
      next: (detail: HackathonDetail) => {
        this.hackathonName = detail.name;
        this.themeColor = detail.themeColorHex || '#00FF66';
        this.areResultsPublished = detail.areResultsPublished; // <-- ДОДАНО: для вкладки Judging

        const textOnTheme = this.getContrastColor(this.themeColor);
        document.documentElement.style.setProperty('--text-on-theme', textOnTheme);

        this.userRole = detail.displayRole === 'Organizer' ? 'organizer' : 'participant';
        if (this.userRole === 'organizer' && this.hackathonId) {
          this.signalRService.joinOrganizerGroup(this.hackathonId);
          this.helpDeskService.fetchRequests(this.hackathonId).subscribe();
        } else if (this.userRole === 'participant' && this.hackathonId) {
          this.dashboardService.getDashboardState(this.hackathonId).subscribe();
          this.infoHelpService.fetchFeed(this.hackathonId).subscribe(); // <-- ДОДАНО: Стягуємо стрічку при старті
        }
        },
      error: (err) => {
        if (err.status === 403 || err.status === 404) {
          this.redirectAfterRemoval('Your access has been revoked or you were removed from this hackathon.');
        } else {
          console.error('Error loading workspace', err);
          if (!isUpdate) this.hackathonName = 'Connection Error';
        }
      }
    });
  }

  // ✅ Окремо завантажуємо стан таймера — GET /api/Hackathons/{id}/timer
  private loadTimerState(hackathonId: string): void {
    this.http
      .get<{ status: string; remainingSeconds: number; serverUtcNow: string }>(
        `http://localhost:5214/api/Hackathons/${hackathonId}/timer`
      )
      .subscribe({
        next: (payload) => this.timerService.syncFromServer(payload),
        error: (err) => console.error('Failed to load timer state', err)
      });
  }

  ngOnDestroy(): void {
    if (this.hackathonId) {
      this.signalRService.leaveHackathonGroup(this.hackathonId);
    }
    this.subs.forEach(s => s.unsubscribe());
  }

  private redirectAfterRemoval(message: string): void {
    this.router.navigate(['/profile'], {
      state: { kickedMessage: message }
    });
  }

  private getContrastColor(hexColor: string): string {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return yiq >= 128 ? '#0D0D12' : '#FFFFFF';
  }
}
