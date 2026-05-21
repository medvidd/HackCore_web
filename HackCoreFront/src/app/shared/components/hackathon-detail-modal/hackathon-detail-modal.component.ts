import { Component, EventEmitter, Input, OnChanges, Output, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HackathonService, HackathonDetail } from '../../../services/hackathon.service';
import { SignalrService } from '../../../services/signalr.service';
import { Subscription } from 'rxjs';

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

  /** 'delete' | 'leave' | null — який режим підтвердження зараз активний */
  confirmMode: 'delete' | 'leave' | null = null;
  isActionLoading = false;

  private updateSub!: Subscription;

  constructor(
    private hackathonService: HackathonService,
    private signalRService: SignalrService
  ) {}

  ngOnInit() {
    this.updateSub = this.signalRService.hackathonUpdated$.subscribe((hackId: string) => {
      if (this.isOpen && this.hackathonId === hackId) {
        console.log('[SignalR] Updating modal details silently...');
        this.loadHackathonDetails(this.hackathonId, true);
      }
    });
  }

  ngOnDestroy() {
    if (this.updateSub) this.updateSub.unsubscribe();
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
    console.log('Entering workspace...');
  }

  /** Натискання на Delete/Leave — відкриваємо inline-підтвердження */
  onLeaveOrDelete() {
    if (!this.hackDetail) return;
    const isManager = this.hackDetail.userRole === 'Admin' || this.hackDetail.userRole === 'Manager';
    this.confirmMode = isManager ? 'delete' : 'leave';
  }

  /** Скасування підтвердження */
  cancelConfirm() {
    this.confirmMode = null;
  }

  /** Виконання дії після підтвердження */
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
