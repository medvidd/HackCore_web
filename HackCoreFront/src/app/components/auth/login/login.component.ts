import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  passwordVisible = false;
  isLoading = false;
  serverError = '';

  // Блокування після 5 невдалих спроб
  private failedAttempts = 0;
  isBlocked = false;
  blockCountdown = 0;
  private blockTimer: any;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [
        Validators.required,
        Validators.email,
        Validators.maxLength(255)
      ]],
      password: ['', [
        Validators.required,
        Validators.minLength(1)  // мін. перевірка — пуста строка
      ]],
      rememberMe: [false]
    });
  }

  get f() { return this.loginForm.controls; }

  getFieldError(field: string): string {
    const ctrl = this.loginForm.get(field);
    if (!ctrl?.invalid || !ctrl.touched) return '';
    if (ctrl.errors?.['required']) return 'ERR: Обов\'язкове поле';
    if (ctrl.errors?.['email'])    return 'ERR: Невірний формат e-mail';
    if (ctrl.errors?.['maxlength']) return `ERR: Макс. ${ctrl.errors['maxlength'].requiredLength} символів`;
    return 'ERR: Невірне значення';
  }

  fieldClass(field: string): object {
    const ctrl = this.loginForm.get(field);
    return {
      'error':   ctrl?.invalid && ctrl?.touched,
      'success': ctrl?.valid  && ctrl?.touched && !!ctrl.value
    };
  }

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  onSubmit(): void {
    this.serverError = '';

    if (this.isBlocked) return;

    if (this.loginForm.invalid) {
      Object.values(this.loginForm.controls).forEach(c => c.markAsTouched());
      return;
    }

    this.isLoading = true;

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        this.isLoading = false;
        this.failedAttempts = 0;
        this.router.navigate(['/profile']);
      },
      error: (err) => {
        this.isLoading = false;
        this.failedAttempts++;

        const status: number = err.status;
        const msg: string    = err.error?.message || '';

        // ─── Маппінг помилок ───────────────────────────────────────────────
        if (status === 401) {
          const remaining = 5 - this.failedAttempts;
          if (remaining > 0) {
            this.serverError = `ERR_401: Неправильний e-mail або пароль. Залишилось спроб: ${remaining}`;
          } else {
            this.blockAccount();
            return;
          }
        } else if (status === 404) {
          this.serverError = 'ERR_404: Акаунт з таким e-mail не знайдено. Зареєструйтесь.';
        } else if (status === 0) {
          this.serverError = 'ERR_NET: Немає з\'єднання з сервером. Перевірте мережу.';
        } else if (status >= 500) {
          this.serverError = 'ERR_500: Помилка сервера. Спробуйте пізніше.';
        } else {
          this.serverError = `ERR: ${msg || 'Помилка входу. Спробуйте ще раз.'}`;
        }
      }
    });
  }

  private blockAccount(): void {
    this.isBlocked = true;
    this.blockCountdown = 30;
    this.serverError = `ERR_429: Забагато невдалих спроб. Зачекайте ${this.blockCountdown}с.`;

    this.blockTimer = setInterval(() => {
      this.blockCountdown--;
      this.serverError = `ERR_429: Забагато невдалих спроб. Зачекайте ${this.blockCountdown}с.`;
      if (this.blockCountdown <= 0) {
        clearInterval(this.blockTimer);
        this.isBlocked = false;
        this.failedAttempts = 0;
        this.serverError = '';
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.blockTimer) clearInterval(this.blockTimer);
  }
}
