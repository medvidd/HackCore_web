import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';

// ==========================================
// Інтерфейси
// ==========================================
export interface DashboardTeamProgressDto {
  todo: number;
  inProgress: number;
  done: number;
  dropped: number;
}

export interface DashboardTaskDto {
  id: string;
  title: string;
  status: string;
}

export interface DashboardAnnouncementDto {
  title: string | null;
  message: string;
}

export interface DashboardNextEventDto {
  name: string;
  time: string;
  location: string | null;
}

export interface ParticipantDashboardDto {
  currentStage: number; // 1 | 2 | 3 | 4
  hackathonName: string;
  trackName?: string | null;
  qualificationGuidelines?: string | null;
  qualificationDeadline?: string | null;
  qualificationSubmitted: boolean;
  qualificationLink?: string | null;
  teamStatus?: 'pending' | 'approved' | 'rejected' | string;
  isCheckedIn: boolean;
  isTimerRunning: boolean;
  timerEndTime?: string | null;
  teamProgress?: DashboardTeamProgressDto;
  priorityTasks: DashboardTaskDto[];
  latestAnnouncement?: DashboardAnnouncementDto | null;
  nextEvent?: DashboardNextEventDto | null;
}

// ==========================================
// Сервіс
// ==========================================
@Injectable({
  providedIn: 'root'
})
export class ParticipantDashboardService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  // 💡 ДОДАНО: Стейт для бокового меню (щоб знати, чи блокувати Workspace)
  private currentStageSubject = new BehaviorSubject<number>(1);
  currentStage$ = this.currentStageSubject.asObservable();

  constructor(private http: HttpClient) {}

  getDashboardState(hackathonId: string): Observable<ParticipantDashboardDto> {
    return this.http.get<ParticipantDashboardDto>(`${this.apiUrl}/${hackathonId}/dashboard`).pipe(
      tap(state => {
        // 💡 Оновлюємо стан, щоб Лейаут миттєво відреагував
        this.currentStageSubject.next(state.currentStage);
      })
    );
  }

  submitQualification(hackathonId: string, qualificationLink: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/dashboard/qualification`, { qualificationLink });
  }
}
