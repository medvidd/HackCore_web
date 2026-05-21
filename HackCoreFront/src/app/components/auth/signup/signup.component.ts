import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

// ─── Кастомний валідатор: телефон (міжнародний формат) ───────────────────────
function phoneValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null; // optional — пусте значення пропускаємо
  const phoneRegex = /^\+?[1-9]\d{6,14}$/;
  return phoneRegex.test(control.value.replace(/[\s\-()]/g, ''))
    ? null
    : { invalidPhone: true };
}

// ─── Кастомний валідатор: вік мінімум 10 років, максимум 120 ─────────────────
function birthdayValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const birth = new Date(control.value);
  const now = new Date();
  if (isNaN(birth.getTime())) return { invalidDate: true };
  const age = (now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  if (age < 10) return { tooYoung: true };
  if (age > 120) return { tooOld: true };
  return null;
}

// ─── Кастомний валідатор: мінімальна надійність пароля ───────────────────────
function passwordStrengthValidator(control: AbstractControl): ValidationErrors | null {
  const val: string = control.value || '';
  if (val.length < 6) return null; // minLength вже перевіряє це
  const hasUpper = /[A-Z]/.test(val);
  const hasLower = /[a-z]/.test(val);
  const hasDigit = /\d/.test(val);
  if (!hasUpper || !hasLower || !hasDigit) {
    return { weakPassword: true };
  }
  return null;
}

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent implements OnInit {
  signupForm!: FormGroup;
  passwordVisible = false;
  isLoading = false;
  serverError = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.signupForm = this.fb.group({
      firstName: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(100),
        Validators.pattern(/^[a-zA-ZА-ЯҐЄІЇа-яґєії'\- ]+$/)
      ]],
      lastName: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(100),
        Validators.pattern(/^[a-zA-ZА-ЯҐЄІЇа-яґєії'\- ]+$/)
      ]],
      email: ['', [
        Validators.required,
        Validators.email,
        Validators.maxLength(255)
      ]],
      password: ['', [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(128),
        passwordStrengthValidator
      ]],
      phoneNumber: ['', [
        Validators.maxLength(30),
        phoneValidator
      ]],
      birthday: ['', [birthdayValidator]]
    });
  }

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  // ─── Зручний геттер для шаблону ──────────────────────────────────────────
  get f() { return this.signupForm.controls; }

  // ─── Метод для отримання повідомлення помилки поля ───────────────────────
  getFieldError(field: string): string {
    const ctrl = this.signupForm.get(field);
    if (!ctrl?.invalid || !ctrl.touched) return '';

    if (ctrl.errors?.['required'])     return 'This field is required';
    if (ctrl.errors?.['minlength'])    return `Minimum ${ctrl.errors['minlength'].requiredLength} characters`;
    if (ctrl.errors?.['maxlength'])    return `Maximum ${ctrl.errors['maxlength'].requiredLength} characters`;
    if (ctrl.errors?.['email'])        return 'Invalid email format';
    if (ctrl.errors?.['pattern'])      return this.getPatternMessage(field);
    if (ctrl.errors?.['invalidPhone']) return 'Format: +380XXXXXXXXX';
    if (ctrl.errors?.['weakPassword']) return 'Must include uppercase, lowercase, and a number';
    if (ctrl.errors?.['tooYoung'])     return 'Minimum age is 10 years';
    if (ctrl.errors?.['tooOld'])       return 'Check your date of birth';
    if (ctrl.errors?.['invalidDate'])  return 'Invalid date format';
    return 'Invalid value';
  }

  private getPatternMessage(field: string): string {
    if (field === 'firstName' || field === 'lastName') {
      return 'Only letters, spaces, and hyphens are allowed';
    }
    return 'Invalid format';
  }

  // ─── Клас підсвічування поля ─────────────────────────────────────────────
  fieldClass(field: string): object {
    const ctrl = this.signupForm.get(field);
    return {
      'error':   ctrl?.invalid && ctrl?.touched,
      'success': ctrl?.valid  && ctrl?.touched
    };
  }

  // ─── Сила пароля (0–4) ───────────────────────────────────────────────────
  get passwordStrength(): number {
    const val: string = this.f['password'].value || '';
    let score = 0;
    if (val.length >= 6)    score++;
    if (val.length >= 10)   score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val))     score++;
    if (/[^a-zA-Z0-9]/.test(val)) score++;
    return Math.min(score, 4);
  }

  get passwordStrengthLabel(): string {
    const labels = ['', 'WEAK', 'FAIR', 'GOOD', 'STRONG'];
    return labels[this.passwordStrength] || '';
  }

  get passwordStrengthClass(): string {
    const classes = ['', 'strength-weak', 'strength-fair', 'strength-good', 'strength-strong'];
    return classes[this.passwordStrength] || '';
  }

  // ─── Відправка форми ─────────────────────────────────────────────────────
  onSubmit(): void {
    this.serverError = '';
    if (this.signupForm.invalid) {
      this.markAllTouched();
      return;
    }

    this.isLoading = true;
    const formValues = { ...this.signupForm.value };
    if (!formValues.birthday) formValues.birthday = null;

    this.authService.register(formValues).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/profile']);
      },
      error: (err) => {
        this.isLoading = false;
        const msg: string = err.error?.message || '';
        if (msg.toLowerCase().includes('email already exists') ||
          msg.toLowerCase().includes('already exists')) {
          this.serverError = 'Account with this email already exists. Please log in.';
        } else if (err.status === 0) {
          this.serverError = 'No internet connection.';
        } else if (err.status >= 500) {
          this.serverError = 'Server error. Please try again later.';
        } else {
          this.serverError = msg || 'Registration failed. Please try again.';
        }
      }
    });
  }

  private markAllTouched(): void {
    Object.values(this.signupForm.controls).forEach(c => c.markAsTouched());
  }
}
