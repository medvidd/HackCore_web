import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder, FormGroup, ReactiveFormsModule,
  Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { HackathonService } from '../../../services/hackathon.service';

// ─── Валідатор: кінцева дата > початкова ─────────────────────────────────────
function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end   = group.get('endDate')?.value;
  if (start && end && new Date(start) >= new Date(end)) {
    return { invalidDateRange: true };
  }
  return null;
}

// ─── Валідатор: початкова дата не в минулому ──────────────────────────────────
function futureDateValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  return new Date(control.value) <= new Date() ? { pastDate: true } : null;
}

// ─── Валідатор: сумарний час кодингу > 0 ─────────────────────────────────────
function codingTimeValidator(group: AbstractControl): ValidationErrors | null {
  const days  = Number(group.get('allocatedCodingDays')?.value  || 0);
  const hours = Number(group.get('allocatedCodingHours')?.value || 0);
  return days === 0 && hours === 0 ? { zeroCodingTime: true } : null;
}

// ─── Валідатор: coding time не перевищує тривалість події ────────────────────
function codingExceedsDurationValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end   = group.get('endDate')?.value;
  const days  = Number(group.get('allocatedCodingDays')?.value  || 0);
  const hours = Number(group.get('allocatedCodingHours')?.value || 0);

  if (!start || !end) return null;

  const eventDurationMs  = new Date(end).getTime() - new Date(start).getTime();
  if (eventDurationMs <= 0) return null; // dateRangeValidator вже покриє це

  const codingMs = (days * 24 * 60 + hours * 60) * 60 * 1000;
  return codingMs > eventDurationMs ? { codingExceedsDuration: true } : null;
}

@Component({
  selector: 'app-create-hackathon-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-hackathon-modal.component.html',
  styleUrls: ['./create-hackathon-modal.component.scss']
})
export class CreateHackathonModalComponent implements OnInit, OnChanges {
  @Input()  isOpen = false;
  @Output() close  = new EventEmitter<void>();
  @Output() create = new EventEmitter<void>();

  createForm!: FormGroup;
  isSubmitting = false;
  serverError  = '';
  successMsg   = '';

  presetColors = [
    '#00FF66',
    '#00E5FF',
    '#FF6B35',
    '#8B5CF6',
    '#EC4899',
    '#F59E0B',
  ];
  selectedColor = this.presetColors[0];

  constructor(
    private fb: FormBuilder,
    private hackathonService: HackathonService
  ) {}

  ngOnInit(): void {
    this.buildForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen && this.createForm) {
      this.resetForm();
    }
  }

  private buildForm(): void {
    this.createForm = this.fb.group({
      name:        ['', [Validators.required, Validators.maxLength(200)]],
      description: ['', [Validators.required, Validators.maxLength(2000)]],
      themeColorHex: [this.selectedColor, [Validators.required]],
      startDate:   ['', [Validators.required, futureDateValidator]],
      endDate:     ['', [Validators.required]],
      allocatedCodingDays:  [1, [Validators.required, Validators.min(0), Validators.max(30)]],
      allocatedCodingHours: [0, [Validators.required, Validators.min(0), Validators.max(23)]],
      maxTeams:       [null, [Validators.required, Validators.min(1), Validators.max(1000)]],
      maxTeamMembers: [null, [Validators.required, Validators.min(1), Validators.max(50)]]
    }, { validators: [dateRangeValidator, codingTimeValidator, codingExceedsDurationValidator] });
  }

  private resetForm(): void {
    this.createForm.reset({
      themeColorHex:        this.presetColors[0],
      allocatedCodingDays:  1,
      allocatedCodingHours: 0,
    });
    this.selectedColor  = this.presetColors[0];
    this.serverError    = '';
    this.successMsg     = '';
  }

  get f() { return this.createForm.controls; }

  // ─── Хелпери для помилок полів ───────────────────────────────────────────
  getError(field: string): string {
    const ctrl = this.createForm.get(field);
    if (!ctrl?.invalid || !ctrl.touched) return '';
    if (ctrl.errors?.['required'])    return 'This field is required';
    if (ctrl.errors?.['maxlength'])   return `Maximum ${ctrl.errors['maxlength'].requiredLength} characters`;
    if (ctrl.errors?.['min'])         return `Minimum value is ${ctrl.errors['min'].min}`;
    if (ctrl.errors?.['max'])         return `Maximum value is ${ctrl.errors['max'].max}`;
    if (ctrl.errors?.['pastDate'])    return 'Date cannot be in the past';
    return 'Invalid value';
  }

  get dateRangeError(): boolean {
    return !!(
      this.createForm.errors?.['invalidDateRange'] &&
      this.f['endDate'].touched
    );
  }

  get codingTimeError(): boolean {
    return !!(
      this.createForm.errors?.['zeroCodingTime'] &&
      (this.f['allocatedCodingDays'].touched || this.f['allocatedCodingHours'].touched)
    );
  }

  // ─── Coding time перевищує тривалість події ───────────────────────────────
  get codingExceedsDurationError(): boolean {
    return !!(
      this.createForm.errors?.['codingExceedsDuration'] &&
      !this.createForm.errors?.['invalidDateRange'] && // показуємо лише якщо дати коректні
      this.f['startDate'].touched &&
      this.f['endDate'].touched &&
      (this.f['allocatedCodingDays'].touched || this.f['allocatedCodingHours'].touched)
    );
  }

  // ─── Форматує тривалість події для відображення у повідомленні ───────────
  get eventDurationLabel(): string {
    const start = this.f['startDate'].value;
    const end   = this.f['endDate'].value;
    if (!start || !end) return '';
    const diffMs   = new Date(end).getTime() - new Date(start).getTime();
    if (diffMs <= 0) return '';
    const totalMin = Math.floor(diffMs / 60000);
    const d = Math.floor(totalMin / (60 * 24));
    const h = Math.floor((totalMin % (60 * 24)) / 60);
    const parts: string[] = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    return parts.join(' ') || '< 1h';
  }

  fieldClass(field: string): object {
    const ctrl = this.createForm.get(field);
    return {
      'input-error':   ctrl?.invalid && ctrl?.touched,
      'input-success': ctrl?.valid   && ctrl?.touched
    };
  }

  // ─── Колір ───────────────────────────────────────────────────────────────
  selectColor(color: string) {
    this.selectedColor = color;
    this.createForm.patchValue({ themeColorHex: color });
  }

  onCustomColorChange(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    if (val) this.selectColor(val);
  }

  // ─── Submit ──────────────────────────────────────────────────────────────
  onSubmit() {
    this.serverError = '';
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;

    this.hackathonService.createHackathon(this.createForm.value).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMsg   = 'OK! Hackathon was created successfuly';
        this.create.emit();
        setTimeout(() => this.onClose(), 1200);
      },
      error: (err) => {
        this.isSubmitting = false;
        const msg: string = err.error?.message || '';
        if (err.status === 0) {
          this.serverError = 'No internet connection.';
        } else if (err.status === 400) {
          this.serverError = msg || 'Invalid data. Please check your inputs.';
        } else if (err.status === 403) {
          this.serverError = 'You do not have permission to create this hackathon.';
        } else if (err.status >= 500) {
          this.serverError = 'Server error. Please try again later.';
        } else {
          this.serverError = msg || 'Could not create hackathon.';
        }
      }
    });
  }

  onClose() {
    if (this.isSubmitting) return;
    this.resetForm();
    this.close.emit();
  }
}
