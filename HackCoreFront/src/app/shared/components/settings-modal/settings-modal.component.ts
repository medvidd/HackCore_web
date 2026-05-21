import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, FormGroup,
  Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { UserProfile, AuthService } from '../../../services/auth.service';

// ─── Кастомні валідатори ──────────────────────────────────────────────────────

function phoneValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const clean = control.value.replace(/[\s\-()]/g, '');
  return /^\+?[1-9]\d{6,14}$/.test(clean) ? null : { invalidPhone: true };
}

function birthdayValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const birth = new Date(control.value);
  const now   = new Date();
  if (isNaN(birth.getTime())) return { invalidDate: true };
  const age = (now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  if (age < 10)  return { tooYoung: true };
  if (age > 120) return { tooOld: true };
  return null;
}

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const np = control.get('newPassword')?.value;
  const cp = control.get('confirmPassword')?.value;
  return np === cp ? null : { passwordMismatch: true };
}

function newPasswordDifferentValidator(control: AbstractControl): ValidationErrors | null {
  const current = control.get('currentPassword')?.value;
  const newPass  = control.get('newPassword')?.value;
  if (!current || !newPass) return null;
  return current === newPass ? { samePassword: true } : null;
}

function passwordStrengthValidator(control: AbstractControl): ValidationErrors | null {
  const val: string = control.value || '';
  if (val.length < 6) return null;
  if (!/[A-Z]/.test(val) || !/[a-z]/.test(val) || !/\d/.test(val)) {
    return { weakPassword: true };
  }
  return null;
}

@Component({
  selector: 'app-settings-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './settings-modal.component.html',
  styleUrls: ['./settings-modal.component.scss']
})
export class SettingsModalComponent implements OnInit, OnChanges {
  @Input() isOpen = false;
  @Input() userProfile: UserProfile | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() profileUpdated = new EventEmitter<void>();

  settingsForm!: FormGroup;
  passwordForm!: FormGroup;
  deleteForm!: FormGroup;

  isSaving          = false;
  isDeleting        = false;
  isUpdatingPassword = false;

  showPasswordSection = false;
  showDeleteSection   = false;

  // ─── Повідомлення про успіх/помилку ──────────────────────────────────────
  passwordSuccessMsg = '';
  passwordServerErr  = '';
  saveServerErr      = '';
  deleteServerErr    = '';

  avatarGradients = [
    'linear-gradient(135deg, #9C7C38 0%, #D4AF37 100%)',
    'linear-gradient(135deg, #4A5568 0%, #718096 100%)',
    'linear-gradient(135deg, #C05621 0%, #ED8936 100%)',
    'linear-gradient(135deg, #2D3748 0%, #4A5568 100%)',
    'linear-gradient(135deg, #047857 0%, #10B981 100%)',
    'linear-gradient(135deg, #BE185D 0%, #EC4899 100%)',
    'linear-gradient(135deg, #00FF66 0%, #00CC52 100%)',
    'linear-gradient(135deg, #0891B2 0%, #06B6D4 100%)'
  ];

  selectedGradient = this.avatarGradients[6];

  constructor(private fb: FormBuilder, private authService: AuthService) {}

  ngOnInit() { this.initForms(); }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen'] && this.isOpen && this.userProfile) {
      this.initForms();
      this.selectedGradient      = this.userProfile.avatarGradient || this.avatarGradients[6];
      this.showPasswordSection   = false;
      this.showDeleteSection     = false;
      this.passwordSuccessMsg    = '';
      this.passwordServerErr     = '';
      this.saveServerErr         = '';
      this.deleteServerErr       = '';

      let formattedDate = '';
      if (this.userProfile.birthday) {
        formattedDate = new Date(this.userProfile.birthday).toISOString().split('T')[0];
      }

      this.settingsForm.patchValue({
        firstName:   this.userProfile.firstName,
        lastName:    this.userProfile.lastName,
        phoneNumber: this.userProfile.phoneNumber || '',
        birthday:    formattedDate
      });
    }
  }

  initForms() {
    this.settingsForm = this.fb.group({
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
      phoneNumber: ['', [Validators.maxLength(30), phoneValidator]],
      birthday:    ['', [birthdayValidator]]
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword:     ['', [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(128),
        passwordStrengthValidator
      ]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: [passwordMatchValidator, newPasswordDifferentValidator]
    });

    this.deleteForm = this.fb.group({
      confirmText: ['', [Validators.required, Validators.pattern('^DELETE$')]]
    });
  }

  // ─── Геттери для шаблону ─────────────────────────────────────────────────
  get sf() { return this.settingsForm.controls; }
  get pf() { return this.passwordForm.controls; }

  getSettingsError(field: string): string {
    const ctrl = this.settingsForm.get(field);
    if (!ctrl?.invalid || !ctrl.touched) return '';
    if (ctrl.errors?.['required'])     return 'ERR: Обов\'язкове поле';
    if (ctrl.errors?.['minlength'])    return `ERR: Мін. ${ctrl.errors['minlength'].requiredLength} символів`;
    if (ctrl.errors?.['maxlength'])    return `ERR: Макс. ${ctrl.errors['maxlength'].requiredLength} символів`;
    if (ctrl.errors?.['pattern'])      return 'ERR: Тільки літери, пробіл, дефіс';
    if (ctrl.errors?.['invalidPhone']) return 'ERR: Формат: +380XXXXXXXXX';
    if (ctrl.errors?.['tooYoung'])     return 'ERR: Мінімальний вік — 10 років';
    if (ctrl.errors?.['tooOld'])       return 'ERR: Перевірте дату народження';
    if (ctrl.errors?.['invalidDate'])  return 'ERR: Невірний формат дати';
    return 'ERR: Невірне значення';
  }

  getPasswordError(field: string): string {
    const ctrl = this.passwordForm.get(field);
    if (!ctrl?.invalid || !ctrl.touched) return '';
    if (ctrl.errors?.['required'])     return 'ERR: Обов\'язкове поле';
    if (ctrl.errors?.['minlength'])    return `ERR: Мін. ${ctrl.errors['minlength'].requiredLength} символів`;
    if (ctrl.errors?.['maxlength'])    return `ERR: Макс. ${ctrl.errors['maxlength'].requiredLength} символів`;
    if (ctrl.errors?.['weakPassword']) return 'ERR: Потрібні: велика, мала літера і цифра';
    // Крос-поле помилки
    if (field === 'confirmPassword' && ctrl.touched && this.passwordForm.errors?.['passwordMismatch']) {
      return 'ERR: Паролі не збігаються';
    }
    if (field === 'newPassword' && ctrl.touched && this.passwordForm.errors?.['samePassword']) {
      return 'ERR: Новий пароль не може збігатися зі старим';
    }
    return 'ERR: Невірне значення';
  }

  // Перевірка крос-поле помилок окремо для підсвічування полів
  isPasswordMismatch(): boolean {
    return !!(
      this.passwordForm.errors?.['passwordMismatch'] &&
      this.passwordForm.get('confirmPassword')?.touched
    );
  }

  isSamePassword(): boolean {
    return !!(
      this.passwordForm.errors?.['samePassword'] &&
      this.passwordForm.get('newPassword')?.touched
    );
  }

  fieldSettingsClass(field: string): object {
    const ctrl = this.settingsForm.get(field);
    return {
      'error':   ctrl?.invalid && ctrl?.touched,
      'success': ctrl?.valid   && ctrl?.touched
    };
  }

  // ─── Strength ────────────────────────────────────────────────────────────
  get newPasswordStrength(): number {
    const val: string = this.pf['newPassword'].value || '';
    let score = 0;
    if (val.length >= 6)   score++;
    if (val.length >= 10)  score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val))    score++;
    if (/[^a-zA-Z0-9]/.test(val)) score++;
    return Math.min(score, 4);
  }

  get newPasswordStrengthLabel(): string {
    return ['', 'WEAK', 'FAIR', 'GOOD', 'STRONG'][this.newPasswordStrength] || '';
  }

  get newPasswordStrengthClass(): string {
    return ['', 'strength-weak', 'strength-fair', 'strength-good', 'strength-strong'][this.newPasswordStrength] || '';
  }

  // ─── Actions ─────────────────────────────────────────────────────────────
  selectGradient(gradient: string) { this.selectedGradient = gradient; }

  onClose() { this.close.emit(); }

  onSave() {
    this.saveServerErr = '';
    if (this.settingsForm.invalid) {
      Object.values(this.settingsForm.controls).forEach(c => c.markAsTouched());
      return;
    }

    this.isSaving = true;
    const updateData = { ...this.settingsForm.value, avatarGradient: this.selectedGradient };
    if (!updateData.birthday) updateData.birthday = null;

    this.authService.updateProfile(updateData).subscribe({
      next: () => {
        this.isSaving = false;
        this.profileUpdated.emit();
        this.onClose();
      },
      error: (err) => {
        this.isSaving = false;
        const msg: string = err.error?.message || '';
        if (err.status === 0) {
          this.saveServerErr = 'ERR_NET: Немає з\'єднання з сервером.';
        } else if (err.status >= 500) {
          this.saveServerErr = 'ERR_500: Помилка сервера. Спробуйте пізніше.';
        } else {
          this.saveServerErr = `ERR: ${msg || 'Не вдалося зберегти зміни.'}`;
        }
      }
    });
  }

  togglePasswordSection() {
    this.showPasswordSection = !this.showPasswordSection;
    if (!this.showPasswordSection) {
      this.passwordForm.reset();
      this.passwordSuccessMsg = '';
      this.passwordServerErr  = '';
    }
  }

  onChangePassword() {
    this.passwordServerErr  = '';
    this.passwordSuccessMsg = '';

    if (this.passwordForm.invalid) {
      Object.values(this.passwordForm.controls).forEach(c => c.markAsTouched());
      return;
    }

    this.isUpdatingPassword = true;
    const { currentPassword, newPassword } = this.passwordForm.value;

    this.authService.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.isUpdatingPassword = false;
        this.passwordSuccessMsg = 'OK: Пароль успішно змінено!';
        setTimeout(() => this.togglePasswordSection(), 2000);
      },
      error: (err) => {
        this.isUpdatingPassword = false;
        const msg: string = err.error?.message || '';
        if (msg.toLowerCase().includes('incorrect') || err.status === 400) {
          this.passwordServerErr = 'ERR_400: Неправильний поточний пароль.';
        } else if (err.status === 0) {
          this.passwordServerErr = 'ERR_NET: Немає з\'єднання з сервером.';
        } else {
          this.passwordServerErr = `ERR: ${msg || 'Не вдалося змінити пароль.'}`;
        }
      }
    });
  }

  toggleDeleteSection() {
    this.showDeleteSection = !this.showDeleteSection;
    if (!this.showDeleteSection) {
      this.deleteForm.reset();
      this.deleteServerErr = '';
    }
  }

  onConfirmDelete() {
    this.deleteServerErr = '';
    if (this.deleteForm.invalid) {
      this.deleteForm.get('confirmText')?.markAsTouched();
      return;
    }

    this.isDeleting = true;
    this.authService.deleteAccount().subscribe({
      next: () => { /* AuthService зробить logout */ },
      error: (err) => {
        this.isDeleting = false;
        const msg: string = err.error?.message || '';
        if (err.status === 0) {
          this.deleteServerErr = 'ERR_NET: Немає з\'єднання з сервером.';
        } else {
          this.deleteServerErr = `ERR: ${msg || 'Не вдалося видалити акаунт.'}`;
        }
      }
    });
  }
}
