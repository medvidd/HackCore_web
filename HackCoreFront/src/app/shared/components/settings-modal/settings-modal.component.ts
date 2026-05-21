import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { UserProfile, AuthService } from '../../../services/auth.service';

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

  isSaving = false;
  isDeleting = false;
  isUpdatingPassword = false;

  // Стейт для відображення розгорнутих панелей
  showPasswordSection = false;
  showDeleteSection = false;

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

  ngOnInit() {
    this.initForms();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen'] && this.isOpen && this.userProfile) {
      this.initForms(); // Скидаємо форми при кожному відкритті
      this.selectedGradient = this.userProfile.avatarGradient || this.avatarGradients[6];
      this.showPasswordSection = false;
      this.showDeleteSection = false;

      let formattedDate = '';
      if (this.userProfile.birthday) {
        formattedDate = new Date(this.userProfile.birthday).toISOString().split('T')[0];
      }

      this.settingsForm.patchValue({
        firstName: this.userProfile.firstName,
        lastName: this.userProfile.lastName,
        phoneNumber: this.userProfile.phoneNumber || '',
        birthday: formattedDate
      });
    }
  }

  initForms() {
    // 1. Форма профілю
    this.settingsForm = this.fb.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      phoneNumber: [''],
      birthday: ['']
    });

    // 2. Форма зміни пароля
    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });

    // 3. Форма видалення акаунту
    this.deleteForm = this.fb.group({
      confirmText: ['', [Validators.required, Validators.pattern('^DELETE$')]] // Тільки точний збіг
    });
  }

  // Кастомний валідатор для перевірки збігу паролів
  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.get('newPassword')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  selectGradient(gradient: string) {
    this.selectedGradient = gradient;
  }

  onClose() {
    this.close.emit();
  }

  // --- Основні налаштування ---
  onSave() {
    if (this.settingsForm.invalid) return;

    this.isSaving = true;
    const updateData = {
      ...this.settingsForm.value,
      avatarGradient: this.selectedGradient
    };

    if (!updateData.birthday) updateData.birthday = null;

    this.authService.updateProfile(updateData).subscribe({
      next: () => {
        this.isSaving = false;
        this.profileUpdated.emit();
        this.onClose();
      },
      error: (err) => {
        console.error('Error updating profile:', err);
        this.isSaving = false;
      }
    });
  }

  // --- Логіка зміни пароля ---
  togglePasswordSection() {
    this.showPasswordSection = !this.showPasswordSection;
    if (!this.showPasswordSection) this.passwordForm.reset();
  }

  onChangePassword() {
    if (this.passwordForm.invalid) return;
    this.isUpdatingPassword = true;

    const { currentPassword, newPassword } = this.passwordForm.value;

    this.authService.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.isUpdatingPassword = false;
        this.togglePasswordSection();
      },
      error: (err) => {
        this.isUpdatingPassword = false;
        console.error('Error changing password:', err);
      }
    });
  }

  // --- Логіка видалення акаунту ---
  toggleDeleteSection() {
    this.showDeleteSection = !this.showDeleteSection;
    if (!this.showDeleteSection) this.deleteForm.reset();
  }

  onConfirmDelete() {
    if (this.deleteForm.invalid) return;

    this.isDeleting = true;
    this.authService.deleteAccount().subscribe({
      next: () => {
        // AuthService автоматично зробить logout
      },
      error: (err) => {
        console.error('Error deleting account:', err);
        this.isDeleting = false;
      }
    });
  }
}
