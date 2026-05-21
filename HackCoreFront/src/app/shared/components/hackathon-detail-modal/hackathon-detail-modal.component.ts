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

  // Передаємо boolean: true - якщо треба оновити список (видалили/покинули)
  @Output() close = new EventEmitter<boolean>();

  hackDetail: HackathonDetail | null = null;
  isCopied = false;
  isLoading = false;

  private updateSub!: Subscription;

  constructor(
    private hackathonService: HackathonService,
    private signalRService: SignalrService // 3. ІНЖЕКЦІЯ СЕРВІСУ
  ) {}

  ngOnInit() {
    // 4. ПІДПИСКА НА ОНОВЛЕННЯ
    this.updateSub = this.signalRService.hackathonUpdated$.subscribe((hackId: string) => {
      // Якщо модалка ВІДКРИТА і оновився САМЕ ТОЙ хакатон, який ми зараз дивимось
      if (this.isOpen && this.hackathonId === hackId) {
        console.log('[SignalR] Updating modal details silently...');
        this.loadHackathonDetails(this.hackathonId, true); // true = тихе оновлення
      }
    });
  }

  ngOnDestroy() {
    // Очищаємо підписку, щоб не було витоку пам'яті
    if (this.updateSub) {
      this.updateSub.unsubscribe();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen && this.hackathonId) {
      this.loadHackathonDetails(this.hackathonId, false); // Звичайне завантаження (з лоадером)
    }
  }

  loadHackathonDetails(id: string, isSilentReload: boolean = false) {
    if (!isSilentReload) {
      this.isLoading = true; // Показуємо лоадер тільки якщо це перше відкриття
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
        if (!isSilentReload) {
          this.onClose(false);
        }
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

  onClose(needsRefresh: boolean = false) {
    this.close.emit(needsRefresh);
  }

  onEnter() {
    console.log('Entering workspace...');
  }

  onLeaveOrDelete() {
    if (!this.hackDetail || !this.hackathonId) return;

    if (this.hackDetail.userRole === 'Admin') {
      if (confirm('Are you sure you want to PERMANENTLY DELETE this Hackathon?')) {
        this.hackathonService.deleteHackathon(this.hackathonId).subscribe({
          next: () => this.onClose(true), // Закриваємо і кажемо профілю оновити список
          error: (err) => alert(err.error?.message || 'Error deleting')
        });
      }
    } else {
      if (confirm('Are you sure you want to leave this hackathon?')) {
        this.hackathonService.leaveHackathon(this.hackathonId).subscribe({
          next: () => this.onClose(true),
          error: (err) => alert(err.error?.message || 'Error leaving')
        });
      }
    }
  }
}
