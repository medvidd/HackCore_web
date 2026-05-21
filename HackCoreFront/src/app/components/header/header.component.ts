import { Component, OnInit } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {
  isLoggedIn = false;

  // Початкові дані (до завантаження)
  user = {
    firstName: 'User',
    initials: 'U',
    avatarGradient: 'linear-gradient(135deg, #00FF66 0%, #00CC52 100%)' // Дефолтний фон
  };

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit() {
    // Підписуємося на стан авторизації
    this.authService.isLoggedIn$.subscribe(status => {
      this.isLoggedIn = status;

      // Якщо користувач увійшов, завантажуємо його реальні дані
      if (status) {
        this.loadUserData();
      }
    });
  }

  loadUserData() {
    this.authService.getMyProfile().subscribe({
      next: (profile) => {
        this.user.firstName = profile.firstName;
        // Формуємо ініціали з перших літер імені та прізвища
        this.user.initials = `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();
        // Підтягуємо збережений градієнт аватарки
        if (profile.avatarGradient) {
          this.user.avatarGradient = profile.avatarGradient;
        }
      },
      error: (err) => {
        console.error('Could not load user data:', err);
      }
    });
  }

  scrollToSection(id: string) {
    // Перевіряємо, чи ми вже на головній сторінці
    if (this.router.url === '/' || this.router.url.startsWith('/#')) {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      this.router.navigate(['/']).then(() => {
        setTimeout(() => {
          const element = document.getElementById(id);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      });
    }
  }
}
