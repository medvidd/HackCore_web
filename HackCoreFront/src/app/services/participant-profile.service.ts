import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

export interface ParticipantProfileDto {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  birthday?: string;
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

  private myProfileSubject = new BehaviorSubject<ParticipantProfileDto | null>(null);
  myProfile$ = this.myProfileSubject.asObservable();

  constructor(private http: HttpClient) {}

  fetchMyProfile(hackathonId: string): Observable<ParticipantProfileDto> {
    return this.http.get<ParticipantProfileDto>(`${this.apiUrl}/${hackathonId}/participants/me`).pipe(
      tap(profile => {
        this.myProfileSubject.next(profile);
      })
    );
  }

  updateMyProfile(hackathonId: string, data: UpdateParticipantProfileDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/participants/me`, data).pipe(
      tap(() => {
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
