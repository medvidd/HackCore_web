import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// ==========================================
// Інтерфейси (відповідають DTO з бекенду)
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

  // Стадія 2 & 3
  trackName?: string | null;
  qualificationGuidelines?: string | null;
  qualificationDeadline?: string | null;
  qualificationSubmitted: boolean;
  qualificationLink?: string | null;

  // Стадія 3
  teamStatus?: 'pending' | 'approved' | 'rejected' | string;
  isCheckedIn: boolean;
  isTimerRunning: boolean;

  // Стадія 4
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

  constructor(private http: HttpClient) {}

  /**
   * Отримати поточний стан Дашборду (визначає стадію та повертає дані)
   */
  getDashboardState(hackathonId: string): Observable<ParticipantDashboardDto> {
    return this.http.get<ParticipantDashboardDto>(`${this.apiUrl}/${hackathonId}/dashboard`);
  }

  /**
   * Відправити посилання на кваліфікаційне завдання (Стадія 2)
   */
  submitQualification(hackathonId: string, qualificationLink: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/dashboard/qualification`, { qualificationLink });
  }
}
