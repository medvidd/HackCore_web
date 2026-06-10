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
  tag?: string | null; // <--- ДОДАНО: Це вирішує вашу помилку компіляції
}

@Injectable({
  providedIn: 'root'
})
export class InfoHelpService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  private feedSubject = new BehaviorSubject<ParticipantNotificationDto[]>([]);
  public feed$ = this.feedSubject.asObservable();

  private unreadCountSubject = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(
    private http: HttpClient,
    private signalR: SignalrService
  ) {
    this.setupSignalRSubscriptions();
  }

  private getLastReadTime(hackathonId: string): number {
    const stored = localStorage.getItem(`HackCore_LastRead_${hackathonId}`);
    return stored ? parseInt(stored, 10) : 0;
  }

  public markAllAsRead(hackathonId: string): void {
    localStorage.setItem(`HackCore_LastRead_${hackathonId}`, Date.now().toString());
    this.unreadCountSubject.next(0);
  }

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
        this.recalculateUnreadCount(hackathonId, feed);
      })
    );
  }

  // 2. Відправка запиту
  public submitHelpRequest(hackathonId: string, message: string): Observable<ParticipantNotificationDto> {
    const payload = { message };
    return this.http.post<ParticipantNotificationDto>(`${this.apiUrl}/${hackathonId}/info-help/help-requests`, payload).pipe(
      tap((newRequest) => {
        const currentFeed = this.feedSubject.value;
        // Перевіряємо, чи немає вже такого запиту (захист від дублювання з SignalR)
        if (!currentFeed.some(x => x.id === newRequest.id)) {
          this.feedSubject.next([newRequest, ...currentFeed]);
        }
      })
    );
  }

  // 3. Динамічне оновлення через SignalR
  private setupSignalRSubscriptions(): void {
    // Коли приходить анонс або ВІДПОВІДЬ
    this.signalR.newAnnouncement$.subscribe(announcement => {
      const newNotification: ParticipantNotificationDto = {
        id: announcement.id,
        message: announcement.message,
        timestamp: announcement.createdAt,
        type: 'Announcement',
        isResolved: false,
        isImportant: announcement.targetTeamId != null,
        tag: announcement.tag // <--- Передаємо тег з SignalR до UI
      };

      const currentFeed = this.feedSubject.value;
      if (!currentFeed.some(x => x.id === newNotification.id)) {
        this.feedSubject.next([newNotification, ...currentFeed]);
        this.unreadCountSubject.next(this.unreadCountSubject.value + 1);
      }
    });

    // Коли ХТОСЬ ІЗ КОМАНДИ створив запит (динамічно з'являється у всіх в команді)
    this.signalR.teamHelpRequestCreated$.subscribe(req => {
      const currentFeed = this.feedSubject.value;
      if (!currentFeed.some(x => x.id === req.id)) {
        this.feedSubject.next([req, ...currentFeed]);
      }
    });

    // Коли ментор вирішує ваш запит
    this.signalR.yourRequestResolved$.subscribe(requestId => {
      const currentFeed = this.feedSubject.value;
      const updatedFeed = currentFeed.map(item =>
        item.id === requestId ? { ...item, isResolved: true } : item
      );
      this.feedSubject.next(updatedFeed);
      this.unreadCountSubject.next(this.unreadCountSubject.value + 1);
    });
  }
}
