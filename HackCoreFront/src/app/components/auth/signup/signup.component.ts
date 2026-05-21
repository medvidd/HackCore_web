import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service'; // ПІДКЛЮЧЕНО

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
  errorMessage = ''; // Для відображення помилок з бекенду

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService // ПІДКЛЮЧЕНО
  ) {}

  ngOnInit(): void {
    this.signupForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      phoneNumber: ['', [Validators.maxLength(30)]],
      birthday: [''] // Формат YYYY-MM-DD ідеально підходить для C# DateOnly
    });
  }

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  onSubmit(): void {
    if (this.signupForm.valid) {
      // Створюємо копію даних форми
      const formValues = { ...this.signupForm.value };

      // Якщо день народження порожній, передаємо null замість ""
      if (!formValues.birthday) {
        formValues.birthday = null;
      }

      // Тепер відправляємо очищені дані
      this.authService.register(formValues).subscribe({
        next: () => {
          this.router.navigate(['/profile']); // Успішно - йдемо в профіль
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Registration failed. Try again.';
          console.error(err);
        }
      });
    } else {
      this.markFormGroupTouched(this.signupForm);
    }
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
    });
  }
}
