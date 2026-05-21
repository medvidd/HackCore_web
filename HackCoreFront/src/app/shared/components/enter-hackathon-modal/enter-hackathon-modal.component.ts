import { Component, EventEmitter, Input, Output, ViewChildren, QueryList, ElementRef, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-enter-hackathon-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './enter-hackathon-modal.component.html',
  styleUrls: ['./enter-hackathon-modal.component.scss']
})
export class EnterHackathonModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @Output() join = new EventEmitter<string>();

  // Отримуємо всі 10 input елементів для керування фокусом
  @ViewChildren('codeInput') codeInputs!: QueryList<ElementRef<HTMLInputElement>>;

  // Масив з 10 порожніх рядків
  codeArray: string[] = new Array(10).fill('');

  // Фокус на першому полі при відкритті
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      setTimeout(() => this.focusInput(0), 100);
    }
  }

  get isComplete(): boolean {
    return this.codeArray.every(char => char !== '');
  }

  get enteredCount(): number {
    return this.codeArray.filter(char => char !== '').length;
  }

  // Обробка вводу символу
  onInput(event: Event, index: number) {
    const inputElement = event.target as HTMLInputElement;
    let value = inputElement.value.toUpperCase();

    // Залишаємо тільки літери та цифри
    value = value.replace(/[^A-Z0-9]/g, '');
    inputElement.value = value; // Оновлюємо DOM
    this.codeArray[index] = value; // Оновлюємо стан

    // Якщо введено валідний символ - фокус на наступне поле
    if (value && index < 9) {
      this.focusInput(index + 1);
    }
  }

  // Обробка Backspace
  onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === 'Backspace' && !this.codeArray[index] && index > 0) {
      this.focusInput(index - 1);
    }
  }

  // Обробка вставлення (Paste)
  onPaste(event: ClipboardEvent) {
    event.preventDefault();
    const clipboardData = event.clipboardData?.getData('text') || '';

    // Очищуємо та залишаємо тільки A-Z, 0-9
    const pastedText = clipboardData.toUpperCase().replace(/[^A-Z0-9]/g, '');

    for (let i = 0; i < Math.min(pastedText.length, 10); i++) {
      this.codeArray[i] = pastedText[i];
    }

    // Шукаємо перше порожнє поле
    const nextEmptyIndex = this.codeArray.findIndex(c => !c);

    if (nextEmptyIndex !== -1) {
      this.focusInput(nextEmptyIndex);
    } else {
      this.focusInput(9); // Фокус на останньому
    }
  }

  // Допоміжний метод для фокусування
  private focusInput(index: number) {
    const inputsArray = this.codeInputs.toArray();
    if (inputsArray[index]) {
      inputsArray[index].nativeElement.focus();
    }
  }

  // Для оптимізації *ngFor
  trackByIndex(index: number): number {
    return index;
  }

  onSubmit() {
    if (this.isComplete) {
      const fullCode = this.codeArray.join('');
      this.join.emit(fullCode);
      this.onClose();
    }
  }

  onClose() {
    this.codeArray = new Array(10).fill(''); // Очищуємо код
    this.close.emit();
  }
}
