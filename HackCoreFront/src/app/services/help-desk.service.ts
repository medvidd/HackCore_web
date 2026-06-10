import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { SignalrService } from './signalr.service';

export interface HelpRequestDto {
  id: string;
  teamId: string;
  teamName: string;
  message: string;
  isResolved: boolean;
  createdAt: string;
}

export interface AnnouncementDto {
  id: string;
  tag: string | null;
  message: string;
  createdAt: string;
  senderName: string;
  targetTeamId: string | null;
  targetTeamName: string | null;
}

export interface SendAnnouncementDto {
  tag: string | null;
  message: string;
  targetTeamId: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class HelpDeskService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  // State Management
  private requestsSubject = new BehaviorSubject<HelpRequestDto[]>([]);
  private announcementsSubject = new BehaviorSubject<AnnouncementDto[]>([]);
  private unresolvedCountSubject = new BehaviorSubject<number>(0);

  requests$ = this.requestsSubject.asObservable();
  announcements$ = this.announcementsSubject.asObservable();
  unresolvedCount$ = this.unresolvedCountSubject.asObservable();

  constructor(
    private http: HttpClient,
    private signalR: SignalrService
  ) {
    this.initSignalRListeners();
  }

  private initSignalRListeners() {
    this.signalR.newHelpRequest$.subscribe(request => {
      const current = this.requestsSubject.value;
      this.requestsSubject.next([request, ...current]);
      this.updateUnresolvedCount();
    });

    this.signalR.helpRequestResolved$.subscribe(id => {
      const current = this.requestsSubject.value.map(req =>
        req.id.toLowerCase() === id.toLowerCase() ? { ...req, isResolved: true } : req
      );
      this.requestsSubject.next(current);
      this.updateUnresolvedCount();
    });

    this.signalR.newAnnouncement$.subscribe(announcement => {
      const current = this.announcementsSubject.value;
      this.announcementsSubject.next([announcement, ...current]);
    });
  }

  private updateUnresolvedCount() {
    const count = this.requestsSubject.value.filter(r => !r.isResolved).length;
    this.unresolvedCountSubject.next(count);
  }

  // ─── HTTP Запити ──────────────────────────────────────────────────────

  fetchRequests(hackathonId: string): Observable<HelpRequestDto[]> {
    return this.http.get<HelpRequestDto[]>(`${this.apiUrl}/${hackathonId}/help-desk/requests`).pipe(
      tap(data => {
        this.requestsSubject.next(data);
        this.updateUnresolvedCount();
      })
    );
  }

  fetchAnnouncements(hackathonId: string): Observable<AnnouncementDto[]> {
    return this.http.get<AnnouncementDto[]>(`${this.apiUrl}/${hackathonId}/help-desk/announcements`).pipe(
      tap(data => this.announcementsSubject.next(data))
    );
  }

  resolveRequest(hackathonId: string, id: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${hackathonId}/help-desk/requests/${id}/resolve`, {}).pipe(
      // 💡 Оптимістичне оновлення для миттєвої зміни в UI
      tap(() => {
        const current = this.requestsSubject.value.map(req =>
          req.id.toLowerCase() === id.toLowerCase() ? { ...req, isResolved: true } : req
        );
        this.requestsSubject.next(current);
        this.updateUnresolvedCount();
      })
    );
  }

  sendAnnouncement(hackathonId: string, dto: SendAnnouncementDto): Observable<AnnouncementDto> {
    return this.http.post<AnnouncementDto>(`${this.apiUrl}/${hackathonId}/help-desk/announcements`, dto);
  }
}
