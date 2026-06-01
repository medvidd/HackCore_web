import { Component, EventEmitter, Input, OnChanges, Output, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HackathonService, HackathonDetail } from '../../../services/hackathon.service';
import { SignalrService } from '../../../services/signalr.service';
import { AuthService } from '../../../services/auth.service';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-hackathon-detail-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './hackathon-detail-modal.component.html',
  styleUrls: ['./hackathon-detail-modal.component.scss']
})
export class HackathonDetailModalComponent implements OnChanges, OnInit, OnDestroy {
  @Input() isOpen = false;
  @Input() hackathonId: string | null = null;

  @Output() close = new EventEmitter<boolean>();

  hackDetail: HackathonDetail | null = null;
  isCopied = false;
  isLoading = false;

  confirmMode: 'delete' | 'leave' | null = null;
  isActionLoading = false;

  // ✅ FIX: зберігаємо userId для перевірки в кік-події
  private currentUserId: string | null = null;

  private updateSub!: Subscription;
  private kickSub!: Subscription;

  constructor(
    private hackathonService: HackathonService,
    private signalRService: SignalrService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    // ✅ FIX: завантажуємо свій userId
    this.authService.getMyProfile().subscribe({
      next: (profile) => { this.currentUserId = profile.id; }
    });

    this.updateSub = this.signalRService.hackathonUpdated$.subscribe((hackId: string) => {
      if (this.isOpen && this.hackathonId === hackId) {
        this.loadHackathonDetails(this.hackathonId!, true);
      }
    });

    // ✅ FIX: якщо юзера видалили поки відкрита модалка — закрити і перекинути на профіль
    this.kickSub = this.signalRService.userRemovedFromHackathon$.subscribe(({ hackathonId, userId }) => {
      if (this.isOpen && this.hackathonId === hackathonId && userId === this.currentUserId) {
        this.close.emit(false); // закриваємо без refresh списку (він вже не учасник)
        this.router.navigate(['/profile'], {
          state: { kickedMessage: 'You have been removed from this hackathon by an administrator.' }
        });
      }
    });
  }

  ngOnDestroy() {
    this.updateSub?.unsubscribe();
    this.kickSub?.unsubscribe();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen && this.hackathonId) {
      this.confirmMode = null;
      this.isActionLoading = false;
      this.loadHackathonDetails(this.hackathonId, false);
    }
  }

  loadHackathonDetails(id: string, isSilentReload = false) {
    if (!isSilentReload) {
      this.isLoading = true;
      this.hackDetail = null;
    }

    this.hackathonService.getHackathonDetails(id).subscribe({
      next: (data) => {
        this.hackDetail = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
        if (!isSilentReload) this.onClose(false);
      }
    });
  }

  getRgba(hex: string, alpha: number): string {
    if (!hex) return `rgba(0, 255, 102, ${alpha})`;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  copyJoinCode() {
    if (!this.hackDetail?.joinCode) return;
    navigator.clipboard.writeText(this.hackDetail.joinCode);
    this.isCopied = true;
    setTimeout(() => { this.isCopied = false; }, 2000);
  }

  onClose(needsRefresh = false) {
    if (this.isActionLoading) return;
    this.confirmMode = null;
    this.close.emit(needsRefresh);
  }

  onEnter() {
    if (this.hackathonId) {
      this.router.navigate(['workspace', this.hackathonId]);
      this.onClose();
    }
  }

  onLeaveOrDelete() {
    if (!this.hackDetail) return;
    const isAdmin = this.hackDetail.userRole === 'Admin';
    this.confirmMode = isAdmin ? 'delete' : 'leave';
  }

  cancelConfirm() {
    this.confirmMode = null;
  }

  executeAction() {
    if (!this.hackathonId || !this.confirmMode) return;

    this.isActionLoading = true;

    if (this.confirmMode === 'delete') {
      this.hackathonService.deleteHackathon(this.hackathonId).subscribe({
        next: () => {
          this.isActionLoading = false;
          this.onClose(true);
        },
        error: (err) => {
          this.isActionLoading = false;
          this.confirmMode = null;
          alert(err.error?.message || 'Error deleting');
        }
      });
    } else {
      this.hackathonService.leaveHackathon(this.hackathonId).subscribe({
        next: () => {
          this.isActionLoading = false;
          this.onClose(true);
        },
        error: (err) => {
          this.isActionLoading = false;
          this.confirmMode = null;
          alert(err.error?.message || 'Error leaving');
        }
      });
    }
  }
}
