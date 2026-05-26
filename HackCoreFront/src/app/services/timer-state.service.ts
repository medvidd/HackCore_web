import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';

export type TimerStatus = 'WAITING' | 'RUNNING' | 'PAUSED' | 'FINISHED';

@Injectable({ providedIn: 'root' })
export class TimerStateService {
  private statusSubj = new BehaviorSubject<TimerStatus>('WAITING');
  private secondsSubj = new BehaviorSubject<number>(0);
  private displaySubj = new BehaviorSubject<string>('00:00:00');

  // Змінні, на які підпишуться компоненти
  status$ = this.statusSubj.asObservable();
  seconds$ = this.secondsSubj.asObservable();
  display$ = this.displaySubj.asObservable();

  private timerSub?: Subscription;

  // Ініціалізація при завантаженні (наприклад, 72 години)
  initializeTimer(totalSeconds: number, status: TimerStatus) {
    // Оновлюємо кількість секунд
    this.secondsSubj.next(totalSeconds);

    // Встановлюємо статус, який прийшов з бекенду (WAITING, RUNNING або FINISHED)
    this.statusSubj.next(status);

    // Оновлюємо красиве відображення стрічки таймера
    this.updateDisplay(totalSeconds);

    // Якщо статус з бази даних вже 'RUNNING' (хакатон триває), автоматично запускаємо відлік
    if (status === 'RUNNING') {
      this.start();
    }
  }

  start() {
    if (this.statusSubj.value === 'RUNNING') return;
    this.statusSubj.next('RUNNING');

    this.timerSub = interval(1000).subscribe(() => {
      let current = this.secondsSubj.value;
      if (current > 0) {
        current--;
        this.secondsSubj.next(current);
        this.updateDisplay(current);
      } else {
        this.stop();
      }
    });
  }

  pause() {
    this.statusSubj.next('PAUSED');
    this.timerSub?.unsubscribe();
  }

  stop() {
    this.statusSubj.next('FINISHED');
    this.secondsSubj.next(0);
    this.updateDisplay(0);
    this.timerSub?.unsubscribe();
  }

  addTime(minutes: number) {
    let current = this.secondsSubj.value + (minutes * 60);
    this.secondsSubj.next(current);
    this.updateDisplay(current);
  }

  private updateDisplay(seconds: number) {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    this.displaySubj.next(`${h}:${m}:${s}`);
  }
}
