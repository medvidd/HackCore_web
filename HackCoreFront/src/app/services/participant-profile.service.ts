import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

// DTO, яке ми повертаємо з бекенду (ParticipantsController)
export interface ParticipantProfileDto {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  birthday?: string; // У форматі 'YYYY-MM-DD'
  description: string;
  skills: string[];
}

export interface UpdateParticipantProfileDto {
  description: string;
  skills: string[];
}

@Injectable({
  providedIn: 'root'
})
export class ParticipantProfileService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  // State Management: кешуємо профіль поточного користувача
  private myProfileSubject = new BehaviorSubject<ParticipantProfileDto | null>(null);
  myProfile$ = this.myProfileSubject.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * Отримує профіль з сервера та оновлює BehaviorSubject.
   */
  fetchMyProfile(hackathonId: string): Observable<ParticipantProfileDto> {
    return this.http.get<ParticipantProfileDto>(`${this.apiUrl}/${hackathonId}/participants/me`).pipe(
      tap(profile => {
        this.myProfileSubject.next(profile);
      })
    );
  }

  /**
   * Відправляє оновлені дані на сервер і локально оновлює кеш.
   */
  updateMyProfile(hackathonId: string, data: UpdateParticipantProfileDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/participants/me`, data).pipe(
      tap(() => {
        // Якщо запит успішний, миттєво оновлюємо локальний стан без повторного GET-запиту
        const currentProfile = this.myProfileSubject.value;
        if (currentProfile) {
          this.myProfileSubject.next({
            ...currentProfile,
            description: data.description,
            skills: data.skills
          });
        }
      })
    );
  }

  clearState(): void {
    this.myProfileSubject.next(null);
  }
}
