import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// ==========================================
// Інтерфейси (відповідають DTO з бекенду)
// ==========================================

export interface TrackDto {
  id: string; // Змінено з number на string (Guid)
  name: string;
  qualificationGuidelines: string | null;
  mainTaskGuidelines: string | null;
  qualificationDeadline: string | null;
}

export type EventType = 'general' | 'deadline' | 'meal' | 'workshop' | 'checkpoint';

export interface ScheduleEventDto {
  id: string; // Змінено з number на string (Guid)
  title: string;
  description: string | null;
  eventType: EventType | string;
  startTime: string;
  endTime: string;
  order: number;
}

export interface UpdateScheduleOrderDto {
  eventId: string;
  newOrder: number;
}

// ==========================================
// Сервіс
// ==========================================

@Injectable({
  providedIn: 'root'
})
export class TracksScheduleService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  constructor(private http: HttpClient) {}

  // ─── ТРЕКИ (TRACKS) ──────────────────────────────────────────────────

  getTracks(hackathonId: string): Observable<TrackDto[]> {
    return this.http.get<TrackDto[]>(`${this.apiUrl}/${hackathonId}/tracks`);
  }

  createTrack(hackathonId: string, name: string): Observable<TrackDto> {
    return this.http.post<TrackDto>(`${this.apiUrl}/${hackathonId}/tracks`, { name });
  }

  updateTrackName(hackathonId: string, trackId: string, name: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/tracks/${trackId}/name`, { name });
  }

  updateTrackGuidelines(
    hackathonId: string,
    trackId: string,
    guidelines: { qualificationGuidelines: string | null, mainTaskGuidelines: string | null, qualificationDeadline: string | null }
  ): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/tracks/${trackId}/guidelines`, guidelines);
  }

  deleteTrack(hackathonId: string, trackId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/tracks/${trackId}`);
  }

  // ─── РОЗКЛАД (SCHEDULE) ──────────────────────────────────────────────

  getSchedule(hackathonId: string): Observable<ScheduleEventDto[]> {
    return this.http.get<ScheduleEventDto[]>(`${this.apiUrl}/${hackathonId}/schedule`);
  }

  createEvent(hackathonId: string, event: Omit<ScheduleEventDto, 'id'>): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/schedule`, event);
  }

  updateEvent(hackathonId: string, eventId: string, event: Omit<ScheduleEventDto, 'id'>): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/schedule/${eventId}`, event);
  }

  deleteEvent(hackathonId: string, eventId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/schedule/${eventId}`);
  }

  reorderSchedule(hackathonId: string, orders: UpdateScheduleOrderDto[]): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${hackathonId}/schedule/reorder`, { orders });
  }
}
