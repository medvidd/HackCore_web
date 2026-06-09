import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { SignalrService } from './signalr.service';

export interface ParticipantNotificationDto {
  id: string;
  message: string;
  timestamp: string;
  type: string;      // 'Announcement' | 'HelpRequest'
  isResolved: boolean;
  isImportant: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class InfoHelpService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  private feedSubject = new BehaviorSubject<ParticipantNotificationDto[]>([]);
  public feed$ = this.feedSubject.asObservable();

  // 💡 ДОДАНО: Стейт для лічильника дзвіночка
  private unreadCountSubject = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(
    private http: HttpClient,
    private signalR: SignalrService
  ) {
    this.setupSignalRSubscriptions();
  }

  // 💡 ДОДАНО: Читаємо з пам'яті браузера, коли юзер останній раз заходив
  private getLastReadTime(hackathonId: string): number {
    const stored = localStorage.getItem(`HackCore_LastRead_${hackathonId}`);
    return stored ? parseInt(stored, 10) : 0;
  }

  // 💡 ДОДАНО: Скидаємо лічильник і запам'ятовуємо час
  public markAllAsRead(hackathonId: string): void {
    localStorage.setItem(`HackCore_LastRead_${hackathonId}`, Date.now().toString());
    this.unreadCountSubject.next(0);
  }

  // 💡 ДОДАНО: Рахуємо скільки повідомлень прийшло ПІСЛЯ останнього візиту
  private recalculateUnreadCount(hackathonId: string, feed: ParticipantNotificationDto[]): void {
    const lastRead = this.getLastReadTime(hackathonId);
    // Рахуємо нові Анонси або вирішені запити
    const unread = feed.filter(item =>
      new Date(item.timestamp).getTime() > lastRead
    ).length;
    this.unreadCountSubject.next(unread);
  }

  // 1. Отримання стрічки
  public fetchFeed(hackathonId: string): Observable<ParticipantNotificationDto[]> {
    return this.http.get<ParticipantNotificationDto[]>(`${this.apiUrl}/${hackathonId}/info-help/feed`).pipe(
      tap(feed => {
        this.feedSubject.next(feed);
        this.recalculateUnreadCount(hackathonId, feed); // <-- Рахуємо при завантаженні
      })
    );
  }

  // 2. Відправка запиту
  public submitHelpRequest(hackathonId: string, message: string): Observable<ParticipantNotificationDto> {
    const payload = { message };
    return this.http.post<ParticipantNotificationDto>(`${this.apiUrl}/${hackathonId}/info-help/help-requests`, payload).pipe(
      tap((newRequest) => {
        const currentFeed = this.feedSubject.value;
        this.feedSubject.next([newRequest, ...currentFeed]);
      })
    );
  }

  // 3. Динамічне оновлення через SignalR
  private setupSignalRSubscriptions(): void {
    // Коли приходить анонс
    this.signalR.newAnnouncement$.subscribe(announcement => {
      const newNotification: ParticipantNotificationDto = {
        id: announcement.id,
        message: announcement.message,
        timestamp: announcement.createdAt,
        type: 'Announcement',
        isResolved: false,
        isImportant: announcement.targetTeamId != null
      };
      const currentFeed = this.feedSubject.value;
      this.feedSubject.next([newNotification, ...currentFeed]);

      // 💡 Збільшуємо лічильник для дзвіночка
      this.unreadCountSubject.next(this.unreadCountSubject.value + 1);
    });

    // Коли ментор вирішує ваш запит
    this.signalR.yourRequestResolved$.subscribe(requestId => {
      const currentFeed = this.feedSubject.value;
      const updatedFeed = currentFeed.map(item =>
        item.id === requestId ? { ...item, isResolved: true } : item
      );
      this.feedSubject.next(updatedFeed);

      // 💡 Збільшуємо лічильник, щоб юзер побачив відповідь
      this.unreadCountSubject.next(this.unreadCountSubject.value + 1);
    });
  }
}
