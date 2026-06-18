import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  birthday?: string;
  avatarGradient?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:5214/api';

  private loggedIn = new BehaviorSubject<boolean>(this.hasToken());
  isLoggedIn$ = this.loggedIn.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  private hasToken(): boolean {
    return !!localStorage.getItem('token');
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  register(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/Auth/register`, userData).pipe(
      tap((response: any) => {
        if (response.token) {
          this.handleAuthentication(response.token);
        }
      })
    );
  }

  login(credentials: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/Auth/login`, credentials).pipe(
      tap((response: any) => {
        if (response.token) {
          this.handleAuthentication(response.token);
        }
      })
    );
  }

  private handleAuthentication(token: string) {
    localStorage.setItem('token', token);
    this.loggedIn.next(true);
  }

  logout() {
    localStorage.removeItem('token');
    this.loggedIn.next(false);
    this.router.navigate(['/login']);
  }

  getMyProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/Users/me`).pipe(
      tap(profile => {
        const savedAvatar = localStorage.getItem('userAvatar');
        if (savedAvatar) {
          profile.avatarGradient = savedAvatar;
        } else {
          profile.avatarGradient = 'linear-gradient(135deg, #00FF66 0%, #00CC52 100%)'; // Дефолтний
        }
      })
    );
  }

  updateProfile(profileData: any): Observable<any> {
    if (profileData.avatarGradient) {
      localStorage.setItem('userAvatar', profileData.avatarGradient);
    }
    return this.http.put(`${this.apiUrl}/Users/me`, profileData);
  }

  deleteAccount(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/Users/me`).pipe(
      tap(() => {
        this.logout();
      })
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/Users/change-password`, {
      currentPassword,
      newPassword
    });
  }
}
