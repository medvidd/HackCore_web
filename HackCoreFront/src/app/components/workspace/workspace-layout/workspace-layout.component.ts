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
  notificationCount: number = 0;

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
    this.signalRService.startConnection();

    this.authService.getMyProfile().subscribe({
      next: (profile) => {
        this.currentUserId = profile.id;
        setTimeout(() => {
          this.signalRService.joinUserGroup(profile.id);
        }, 500);
      }
    });

    this.subs.push(
      this.timerService.status$.subscribe(status => {
        setTimeout(() => { this.timerStatus = status; });
      }),
      this.timerService.display$.subscribe(display => {
        setTimeout(() => { this.timerValue = display; });
      })
    );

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
          this.loadTimerState(this.hackathonId);
        }
      })
    );

    this.subs.push(
      this.hackathonService.hackathonSettingsUpdated$.subscribe(() => {
        if (this.hackathonId) this.loadHackathonData(this.hackathonId, true);
      })
    );

    this.subs.push(
      this.signalRService.hackathonUpdated$.subscribe((updatedId) => {
        if (updatedId === this.hackathonId) {
          this.loadHackathonData(this.hackathonId!, true);
        }
      })
    );

    this.subs.push(
      this.signalRService.hackathonDeleted$.subscribe((deletedId) => {
        if (deletedId === this.hackathonId) {
          this.redirectAfterRemoval('This hackathon was permanently deleted by the administrator.');
        }
      })
    );

    this.subs.push(
      this.signalRService.userRemovedFromHackathon$.subscribe(({ hackathonId, userId }) => {
        if (hackathonId === this.hackathonId && userId === this.currentUserId) {
          this.redirectAfterRemoval('You have been removed from this hackathon by an administrator.');
        }
      })
    );

    this.subs.push(
      this.signalRService.timerUpdated$.subscribe((payload) => {
        this.timerService.syncFromServer(payload);
      })
    );

    this.subs.push(
      this.dashboardService.currentStage$.subscribe(stage => {
        setTimeout(() => { this.currentStage = stage; });
      })
    );

    this.subs.push(
      this.signalRService.dashboardStateChanged$.subscribe(() => {
        if (this.userRole === 'participant' && this.hackathonId) {
          this.dashboardService.getDashboardState(this.hackathonId).subscribe();
        }
      })
    );
  }

  loadHackathonData(id: string, isUpdate: boolean = false): void {
    this.hackathonService.getHackathonDetails(id).subscribe({
      next: (detail: HackathonDetail) => {
        this.hackathonName = detail.name;
        this.themeColor = detail.themeColorHex || '#00FF66';
        this.areResultsPublished = detail.areResultsPublished;

        const textOnTheme = this.getContrastColor(this.themeColor);
        document.documentElement.style.setProperty('--text-on-theme', textOnTheme);

        this.userRole = detail.displayRole === 'Organizer' ? 'organizer' : 'participant';

        if (this.userRole === 'organizer' && this.hackathonId) {
          this.signalRService.joinOrganizerGroup(this.hackathonId);
          this.helpDeskService.fetchRequests(this.hackathonId).subscribe();

          this.subs.push(
            this.helpDeskService.unresolvedCount$.subscribe(count => {
              this.notificationCount = count;
            })
          );
        } else if (this.userRole === 'participant' && this.hackathonId) {
          // 💡 Виправлено: Отримуємо стейт дашборду для витягування точного teamId та приєднання до групи команди
          this.dashboardService.getDashboardState(this.hackathonId).subscribe((state: any) => {
            if (state && state.teamId) {
              this.signalRService.joinTeamGroup(state.teamId);
            } else if (state && state.team && state.team.id) {
              this.signalRService.joinTeamGroup(state.team.id);
            }
          });

          this.infoHelpService.fetchFeed(this.hackathonId).subscribe();

          this.subs.push(
            this.infoHelpService.unreadCount$.subscribe(count => {
              this.notificationCount = count;
            })
          );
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
