import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, interval, Subscription } from 'rxjs';

export type TimerStatus = 'WAITING' | 'RUNNING' | 'PAUSED' | 'FINISHED';

interface TimerPayload {
  status: string;
  remainingSeconds: number;
  serverUtcNow: string;
}

/**
 * TimerStateService — єдине джерело правди про стан таймера на фронтенді.
 *
 * Логіка:
 * 1. При відкритті воркспейсу — WorkspaceLayoutComponent робить GET /timer
 *    і викликає syncFromServer() з отриманим payload.
 * 2. При будь-якій зміні від організатора — SignalR доставляє payload
 *    і WorkspaceLayoutComponent знову викликає syncFromServer().
 * 3. Якщо статус RUNNING — сервіс сам декрементує лічильник кожну секунду
 *    локально (щоб не навантажувати SignalR).
 * 4. Команди start/pause/stop/addTime надсилаються через HTTP на бекенд —
 *    відповідь з бекенду або SignalR-подія синхронізують всіх.
 */
@Injectable({ providedIn: 'root' })
export class TimerStateService {
  private readonly apiBase = 'http://localhost:5214/api/Hackathons';

  private statusSubj = new BehaviorSubject<TimerStatus>('WAITING');
  private secondsSubj = new BehaviorSubject<number>(0);
  private displaySubj = new BehaviorSubject<string>('00:00:00');

  status$ = this.statusSubj.asObservable();
  seconds$ = this.secondsSubj.asObservable();
  display$ = this.displaySubj.asObservable();

  private timerSub?: Subscription;

  constructor(private http: HttpClient) {}

  // ─── Синхронізація з сервером ─────────────────────────────────────────

  /**
   * Викликається при першому завантаженні та при кожній SignalR-події TimerUpdated.
   * payload.serverUtcNow компенсує мережеву затримку — якщо таймер Running,
   * ми одразу віднімаємо час, що минув з моменту формування payload на сервері.
   */
  syncFromServer(payload: TimerPayload): void {
    // Компенсація мережевої затримки
    let remaining = payload.remainingSeconds;
    if (payload.status === 'Running') {
      const serverTime = new Date(payload.serverUtcNow).getTime();
      const latencyMs = Date.now() - serverTime;
      remaining = Math.max(0, remaining - Math.round(latencyMs / 1000));
    }

    this.stopLocalTick();
    this.secondsSubj.next(remaining);
    this.updateDisplay(remaining);

    const mappedStatus = this.mapServerStatus(payload.status);
    this.statusSubj.next(mappedStatus);

    if (mappedStatus === 'RUNNING') {
      this.startLocalTick();
    }
  }

  // ─── HTTP-команди (викликаються з organizer-dashboard) ───────────────

  sendStart(hackathonId: string) {
    return this.http.post<TimerPayload>(
      `${this.apiBase}/${hackathonId}/timer/start`, {}
    );
  }

  sendPause(hackathonId: string) {
    return this.http.post<TimerPayload>(
      `${this.apiBase}/${hackathonId}/timer/pause`, {}
    );
  }

  sendStop(hackathonId: string) {
    return this.http.post<TimerPayload>(
      `${this.apiBase}/${hackathonId}/timer/stop`, {}
    );
  }

  sendAddTime(hackathonId: string, minutes: number) {
    return this.http.post<TimerPayload>(
      `${this.apiBase}/${hackathonId}/timer/add-time`, { minutes }
    );
  }

  // ─── Приватні методи ──────────────────────────────────────────────────

  private startLocalTick(): void {
    this.timerSub = interval(1000).subscribe(() => {
      const current = this.secondsSubj.value;
      if (current > 0) {
        const next = current - 1;
        this.secondsSubj.next(next);
        this.updateDisplay(next);
      } else {
        // Час вийшов локально — зупиняємо UI (сервер теж автоматично переводить у Finished)
        this.stopLocalTick();
        this.statusSubj.next('FINISHED');
        this.updateDisplay(0);
      }
    });
  }

  private stopLocalTick(): void {
    this.timerSub?.unsubscribe();
    this.timerSub = undefined;
  }

  private updateDisplay(seconds: number): void {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    this.displaySubj.next(`${h}:${m}:${s}`);
  }

  private mapServerStatus(serverStatus: string): TimerStatus {
    switch (serverStatus) {
      case 'Running':  return 'RUNNING';
      case 'Paused':   return 'PAUSED';
      case 'Finished': return 'FINISHED';
      default:         return 'WAITING';  // NotStarted
    }
  }
}
