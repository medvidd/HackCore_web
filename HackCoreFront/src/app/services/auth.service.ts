import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // TODO: Замініть порт на той, де працює ваш ASP.NET Core API (наприклад 7111 або 5001)
  private apiUrl = 'http://localhost:5214/api/Auth';

  // BehaviorSubject дозволяє іншим компонентам (як Header) "підписатися" на зміни статусу
  private loggedIn = new BehaviorSubject<boolean>(this.hasToken());
  isLoggedIn$ = this.loggedIn.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  // Перевірка наявності токена
  private hasToken(): boolean {
    return !!localStorage.getItem('token');
  }

  // Отримання токена для інтерцептора
  getToken(): string | null {
    return localStorage.getItem('token');
  }

  // Реєстрація
  register(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, userData).pipe(
      tap((response: any) => {
        if (response.token) {
          this.handleAuthentication(response.token);
        }
      })
    );
  }

  // Вхід
  login(credentials: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, credentials).pipe(
      tap((response: any) => {
        if (response.token) {
          this.handleAuthentication(response.token);
        }
      })
    );
  }

  // Збереження токена та оновлення стану
  private handleAuthentication(token: string) {
    localStorage.setItem('token', token);
    this.loggedIn.next(true); // Повідомляємо додаток, що користувач увійшов
  }

  // Вихід з акаунту
  logout() {
    localStorage.removeItem('token');
    this.loggedIn.next(false); // Повідомляємо додаток про вихід
    this.router.navigate(['/login']); // Перенаправляємо на сторінку входу
  }
}
