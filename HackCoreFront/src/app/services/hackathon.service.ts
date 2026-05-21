import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface HackathonCard {
  id: string;
  name: string;
  date: string;
  participants: number;
  role: string;
  status: string;
}

export interface HackathonDetail {
  id: string;
  name: string;
  description: string;
  themeColorHex: string;
  userRole: string;
  displayRole: string;
  status: string;
  joinCode: string;
  startDate: string;
  endDate: string;
  allocatedCodingDays: number;
  allocatedCodingHours: number;
  maxTeams: number;
  maxTeamMembers: number;
  areResultsPublished: boolean;
  // Додано відсутні поля:
  totalMinutes: number;
  participantsCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class HackathonService {
  private apiUrl = 'http://localhost:5214/api/Hackathons';

  constructor(private http: HttpClient) {}

  getMyHackathons(): Observable<HackathonCard[]> {
    return this.http.get<any[]>(this.apiUrl).pipe(
      map(hackathons => hackathons.map(h => ({
        id: h.id,
        name: h.name,
        date: this.formatDateRange(h.startDate, h.endDate),
        participants: h.participantsCount,
        role: this.mapRole(h.userRole),
        status: this.mapStatus(h.status)
      })))
    );
  }

  getHackathonDetails(id: string): Observable<HackathonDetail> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      map(h => ({
        ...h,
        displayRole: this.mapRole(h.userRole),
        status: this.mapStatus(h.status),
        startDate: this.formatSingleDate(h.startDate),
        endDate: this.formatSingleDate(h.endDate),
        // Рахуємо загальну кількість хвилин на фронтенді
        totalMinutes: (h.allocatedCodingDays * 24 * 60) + (h.allocatedCodingHours * 60),
        // Якщо бекенд ще не передає цю цифру, ставимо 0 за замовчуванням
        participantsCount: h.participantsCount || 0
      }))
    );
  }

  createHackathon(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  enterHackathon(joinCode: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/enter`, { joinCode });
  }

  deleteHackathon(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  leaveHackathon(id: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/leave`, {});
  }

  // --- Допоміжні методи для форматування ---

  private mapStatus(statusCode: number | string): string {
    if (statusCode === 0 || statusCode === 'Upcoming') return 'Upcoming';
    if (statusCode === 1 || statusCode === 'InProgress') return 'In Progress';
    if (statusCode === 2 || statusCode === 'Completed') return 'Completed';
    return 'Unknown';
  }

  private formatDateRange(startISO: string, endISO: string): string {
    if (!startISO || !endISO) return '';
    const start = new Date(startISO);
    const end = new Date(endISO);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const startMonth = monthNames[start.getMonth()];
    const endMonth = monthNames[end.getMonth()];
    const startDay = start.getDate();
    const endDay = end.getDate();
    const year = start.getFullYear();

    if (startMonth === endMonth) {
      return `${startMonth} ${startDay}-${endDay}, ${year}`;
    } else {
      return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
    }
  }

  // Метод для форматування одиночної дати (наприклад: May 20, 2026)
  private formatSingleDate(dateISO: string): string {
    if (!dateISO) return '';
    const d = new Date(dateISO);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${monthNames[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }

  private mapRole(role: string): string {
    if (role === 'Admin' || role === 'Manager') return 'Organizer';
    return 'Participant';
  }
}
