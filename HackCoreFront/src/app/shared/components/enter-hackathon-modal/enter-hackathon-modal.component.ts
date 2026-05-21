import {
  Component, EventEmitter, Input, Output,
  ViewChildren, QueryList, ElementRef, OnChanges, SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HackathonService } from '../../../services/hackathon.service';

type JoinState = 'idle' | 'loading' | 'success' | 'error';

@Component({
  selector: 'app-enter-hackathon-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './enter-hackathon-modal.component.html',
  styleUrls: ['./enter-hackathon-modal.component.scss']
})
export class EnterHackathonModalComponent implements OnChanges {
  @Input()  isOpen = false;
  @Output() close  = new EventEmitter<void>();
  @Output() joined = new EventEmitter<void>(); // батько перезавантажує список

  @ViewChildren('codeInput') codeInputs!: QueryList<ElementRef<HTMLInputElement>>;

  codeArray: string[] = new Array(10).fill('');

  // ─── Стан запиту ─────────────────────────────────────────────────────────
  joinState: JoinState = 'idle';
  errorMsg  = '';
  successMsg = '';

  constructor(private hackathonService: HackathonService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      this.resetState();
      setTimeout(() => this.focusInput(0), 100);
    }
  }

  get isComplete(): boolean {
    return this.codeArray.every(c => c !== '');
  }

  get enteredCount(): number {
    return this.codeArray.filter(c => c !== '').length;
  }

  get isLoading(): boolean { return this.joinState === 'loading'; }

  // ─── Статус рядок у футері ────────────────────────────────────────────────
  get statusText(): string {
    if (this.joinState === 'loading') return 'authenticating...';
    if (this.joinState === 'success') return 'access granted';
    if (this.joinState === 'error')   return 'access denied';
    if (this.isComplete)              return 'ready';
    return `${this.enteredCount}/10 characters entered`;
  }

  get statusClass(): string {
    if (this.joinState === 'success') return 'status-success';
    if (this.joinState === 'error')   return 'status-error';
    if (this.isComplete)              return 'status-ready';
    return '';
  }

  // ─── Введення символів ───────────────────────────────────────────────────
  onInput(event: Event, index: number) {
    // При будь-якому введенні скидаємо помилку
    if (this.joinState === 'error') {
      this.joinState = 'idle';
      this.errorMsg  = '';
    }

    const input = event.target as HTMLInputElement;
    let val = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    input.value = val;
    this.codeArray[index] = val;

    if (val && index < 9) this.focusInput(index + 1);
  }

  onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === 'Backspace' && !this.codeArray[index] && index > 0) {
      this.focusInput(index - 1);
    }
  }

  onPaste(event: ClipboardEvent) {
    event.preventDefault();
    const text = (event.clipboardData?.getData('text') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');

    for (let i = 0; i < Math.min(text.length, 10); i++) {
      this.codeArray[i] = text[i];
    }

    const nextEmpty = this.codeArray.findIndex(c => !c);
    this.focusInput(nextEmpty !== -1 ? nextEmpty : 9);

    if (this.joinState === 'error') {
      this.joinState = 'idle';
      this.errorMsg  = '';
    }
  }

  // ─── Submit ──────────────────────────────────────────────────────────────
  onSubmit() {
    if (!this.isComplete || this.isLoading) return;

    const code = this.codeArray.join('');
    this.joinState  = 'loading';
    this.errorMsg   = '';
    this.successMsg = '';

    this.hackathonService.enterHackathon(code).subscribe({
      next: () => {
        this.joinState  = 'success';
        this.successMsg = 'OK: Ви успішно приєднались до хакатону!';
        this.joined.emit();
        setTimeout(() => this.onClose(), 1400);
      },
      error: (err) => {
        this.joinState = 'error';
        const msg: string = err.error?.message || '';
        const status: number = err.status;

        this.shakeInputs();

        if (status === 404) {
          this.errorMsg = 'Hackathon not found. Please check the code.';
        } else if (status === 409) {
          this.errorMsg = 'You are already a participant of this hackathon.';
        } else if (status === 403) {
          this.errorMsg = 'Joining this hackathon is closed.';
        } else if (status === 0) {
          this.errorMsg = 'No internet connection.';
        } else {
          this.errorMsg = msg || 'Invalid or expired access code.';
        }
      }
    });
  }

  private shakeInputs(): void {
    // Додаємо клас shake — CSS анімація
    const container = document.querySelector('.inputs-container');
    if (container) {
      container.classList.add('shake');
      setTimeout(() => container.classList.remove('shake'), 600);
    }
  }

  private focusInput(index: number): void {
    this.codeInputs?.toArray()[index]?.nativeElement.focus();
  }

  trackByIndex(index: number): number { return index; }

  private resetState(): void {
    this.codeArray  = new Array(10).fill('');
    this.joinState  = 'idle';
    this.errorMsg   = '';
    this.successMsg = '';
  }

  onClose() {
    if (this.isLoading) return;
    this.resetState();
    this.close.emit();
  }
}
