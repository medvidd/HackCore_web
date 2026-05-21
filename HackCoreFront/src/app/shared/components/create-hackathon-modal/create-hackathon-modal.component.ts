import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';

// Кастомний валідатор для перевірки дат
function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;
  if (start && end && new Date(start) >= new Date(end)) {
    return { invalidDateRange: true };
  }
  return null;
}

@Component({
  selector: 'app-create-hackathon-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-hackathon-modal.component.html',
  styleUrls: ['./create-hackathon-modal.component.scss']
})
export class CreateHackathonModalComponent implements OnInit {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @Output() create = new EventEmitter<any>(); // Згодом тут буде тип Dto

  createForm!: FormGroup;
  isSubmitting = false;

  // Попередньо встановлені кольори
  presetColors = [
    '#00FF66', // Neon Green (Default)
    '#00E5FF', // Neon Cyan
    '#FF6B35', // Orange
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#F59E0B', // Amber
  ];

  selectedColor = this.presetColors[0];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.createForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(200)]],
      description: ['', [Validators.required]],
      themeColorHex: [this.selectedColor, [Validators.required]],
      startDate: ['', [Validators.required]],
      endDate: ['', [Validators.required]],
      // Згідно з DTO на бекенді, нам потрібні дні та години.
      allocatedCodingDays: [1, [Validators.required, Validators.min(0), Validators.max(30)]],
      allocatedCodingHours: [0, [Validators.required, Validators.min(0), Validators.max(23)]],
      maxTeams: [null, [Validators.required, Validators.min(1), Validators.max(1000)]],
      maxTeamMembers: [null, [Validators.required, Validators.min(1), Validators.max(50)]]
    }, { validators: dateRangeValidator });
  }

  // Геттери для швидкого доступу в HTML
  get f() { return this.createForm.controls; }

  selectColor(color: string) {
    this.selectedColor = color;
    this.createForm.patchValue({ themeColorHex: color });
  }

  onCustomColorChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      this.selectColor(input.value);
    }
  }

  onClose() {
    this.close.emit();
    // Очищення форми при закритті (опціонально)
    if (!this.isSubmitting) {
      this.createForm.reset({
        themeColorHex: this.presetColors[0],
        allocatedCodingDays: 1,
        allocatedCodingHours: 0,
        maxTeams: 30,
        maxTeamMembers: 4
      });
      this.selectedColor = this.presetColors[0];
    }
  }

  onSubmit() {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const formData = this.createForm.value;

    // Тут буде виклик сервісу, поки що просто емітимо дані
    console.log('Form Data Ready to Send:', formData);
    this.create.emit(formData);

    // Імітація запиту
    setTimeout(() => {
      this.isSubmitting = false;
      this.onClose();
    }, 1000);
  }
}
