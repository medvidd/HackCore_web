import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { HackathonService, HackathonDetail } from '../../../services/hackathon.service';
import { TimerStateService, TimerStatus } from '../../../services/timer-state.service';
import { SignalrService } from '../../../services/signalr.service';
import { AuthService } from '../../../services/auth.service';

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

  // ✅ FIX: зберігаємо userId щоб порівнювати в кік-події
  private currentUserId: string | null = null;

  private timerSubscription?: Subscription;
  private settingsSub?: Subscription;
  private signalRUpdateSub?: Subscription;
  private signalRDeleteSub?: Subscription;
  private signalRKickSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private hackathonService: HackathonService,
    private timerService: TimerStateService,
    private signalRService: SignalrService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.signalRService.startConnection();

    // ✅ FIX: завантажуємо свій userId одразу
    this.authService.getMyProfile().subscribe({
      next: (profile) => { this.currentUserId = profile.id; }
    });

    this.timerSubscription = this.timerService.status$.subscribe(status => {
      setTimeout(() => { this.timerStatus = status; });
    });

    this.timerService.display$.subscribe(display => {
      setTimeout(() => { this.timerValue = display; });
    });

    this.route.paramMap.subscribe(params => {
      this.hackathonId = params.get('id');
      if (this.hackathonId) {
        this.loadHackathonData(this.hackathonId);
      }
    });

    this.settingsSub = this.hackathonService.hackathonSettingsUpdated$.subscribe(() => {
      if (this.hackathonId) this.loadHackathonData(this.hackathonId, true);
    });

    this.signalRUpdateSub = this.signalRService.hackathonUpdated$.subscribe((updatedId) => {
      if (updatedId === this.hackathonId) {
        this.loadHackathonData(this.hackathonId!, true);
      }
    });

    this.signalRDeleteSub = this.signalRService.hackathonDeleted$.subscribe((deletedId) => {
      if (deletedId === this.hackathonId) {
        this.redirectAfterRemoval('This hackathon was permanently deleted by the administrator.');
      }
    });

    // ✅ FIX: підписуємось на кік-подію і порівнюємо userId
    this.signalRKickSub = this.signalRService.userRemovedFromHackathon$.subscribe(({ hackathonId, userId }) => {
      if (hackathonId === this.hackathonId && userId === this.currentUserId) {
        this.redirectAfterRemoval('You have been removed from this hackathon by an administrator.');
      }
    });
  }

  loadHackathonData(id: string, isUpdate: boolean = false): void {
    this.hackathonService.getHackathonDetails(id).subscribe({
      next: (detail: HackathonDetail) => {
        this.hackathonName = detail.name;
        this.themeColor = detail.themeColorHex || '#00FF66';

        const textOnTheme = this.getContrastColor(this.themeColor);
        document.documentElement.style.setProperty('--text-on-theme', textOnTheme);

        this.userRole = detail.displayRole === 'Organizer' ? 'organizer' : 'participant';

        if (!isUpdate) {
          let initialStatus: TimerStatus = 'WAITING';
          if (detail.status === 'In Progress') initialStatus = 'RUNNING';
          else if (detail.status === 'Completed') initialStatus = 'FINISHED';

          this.timerService.initializeTimer(detail.totalMinutes * 60, initialStatus);
        }
      },
      error: (err) => {
        // ✅ FIX: редирект при 403/404 спрацьовує ЗАВЖДИ — і при першому завантаженні, і при оновленні через SignalR
        if (err.status === 403 || err.status === 404) {
          this.redirectAfterRemoval('Your access has been revoked or you were removed from this hackathon.');
        } else {
          console.error('Error loading workspace', err);
          if (!isUpdate) {
            this.hackathonName = 'Connection Error';
          }
        }
      }
    });
  }

  // ✅ FIX: єдиний метод для редиректу — щоб не дублювати логіку
  private redirectAfterRemoval(message: string): void {
    this.router.navigate(['/profile'], {
      state: { kickedMessage: message }
    });
  }

  ngOnDestroy(): void {
    this.timerSubscription?.unsubscribe();
    this.settingsSub?.unsubscribe();
    this.signalRUpdateSub?.unsubscribe();
    this.signalRDeleteSub?.unsubscribe();
    this.signalRKickSub?.unsubscribe();
  }

  private getContrastColor(hexColor: string): string {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#0D0D12' : '#FFFFFF';
  }
}
