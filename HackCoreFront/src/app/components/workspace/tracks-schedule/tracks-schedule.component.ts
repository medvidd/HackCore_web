import { Component, OnInit, HostListener, HostBinding, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarkdownModule, provideMarkdown } from 'ngx-markdown';

export interface Track {
  id: number;
  name: string;
}

export type EventType = 'general' | 'deadline' | 'meal' | 'workshop' | 'checkpoint';

export interface ScheduleEvent {
  id: number;
  title: string;
  type: EventType;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  description: string;
  order: number;
  timeError?: boolean; // Прапорець помилки хронології
}

@Component({
  selector: 'app-tracks-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, MarkdownModule],
  providers: [provideMarkdown()],
  templateUrl: './tracks-schedule.component.html',
  styleUrls: ['./tracks-schedule.component.scss']
})
export class TracksScheduleComponent implements OnInit {
  @HostBinding('class.is-dragging') get draggingClass() { return this.isDragging; }

  activeTab: 'tracks' | 'schedule' = 'tracks';

  // --- TRACKS ---
  tracks: Track[] = [
    { id: 1, name: 'Artificial Intelligence' },
    { id: 2, name: 'Finance Technology' },
    { id: 3, name: 'Climate Tech' },
    { id: 4, name: 'Web3 & Blockchain' },
  ];
  selectedTrack: Track = this.tracks[0];

  qualificationGuidelines = '# Qualification Task\n\nBuild a simple proof-of-concept that demonstrates:\n\n- Core AI/ML functionality\n- Clean code structure\n- Documentation';
  mainTaskGuidelines = '# Main Challenge\n\nCreate an AI-powered solution that addresses one of the following problems:\n\n1. **Healthcare**\n2. **Education**';

  // Розділені дата та час для Deadline
  qualDeadlineDate = '2026-06-10';
  qualDeadlineTime = '23:59';

  showQualificationPreview = false;
  showMainPreview = false;

  trackModalOpen = false;
  editingTrack: Track | null = null;
  trackFormName = '';
  deleteTrackConfirmId: number | null = null;

  // --- SCHEDULE ---
  scheduleEvents: ScheduleEvent[] = [
    { id: 1, title: 'Registration & Check-in', type: 'general', startTime: '2026-06-15T09:00', endTime: '2026-06-15T10:00', description: 'Welcome participants and distribute badges', order: 0 },
    { id: 2, title: 'Lunch Break', type: 'meal', startTime: '2026-06-15T13:00', endTime: '2026-06-15T14:00', description: 'Catered lunch in main hall', order: 1 },
    { id: 3, title: 'API Workshop', type: 'workshop', startTime: '2026-06-15T15:00', endTime: '2026-06-15T16:30', description: 'Learn about available APIs and tools', order: 2 },
    { id: 4, title: 'Submission Deadline', type: 'deadline', startTime: '2026-06-17T18:00', endTime: '2026-06-17T18:00', description: 'Final project submission cutoff', order: 3 },
  ];

  eventModalOpen = false;
  editingEvent: ScheduleEvent | null = null;
  eventForm: any = {}; // Використовуємо any для тимчасових полів startDate/Time

  draggedEventId: number | null = null;
  dragOverEventId: number | null = null;
  showDragWarning = false;

  // Mouse drag state
  isDragging = false;
  private dragStartY = 0;
  private dragThreshold = 5;

  ngOnInit(): void {
    this.validateScheduleTimes();
  }

  // --- TRACKS LOGIC ---
  selectTrack(track: Track) {
    this.selectedTrack = track;
  }

  saveTrackGuidelines() {
    const deadlineISO = `${this.qualDeadlineDate}T${this.qualDeadlineTime}`;
    console.log('Saved:', { track: this.selectedTrack.name, deadline: deadlineISO, qual: this.qualificationGuidelines });
  }

  openTrackModal(track?: Track) {
    this.editingTrack = track || null;
    this.trackFormName = track ? track.name : '';
    this.trackModalOpen = true;
  }

  saveTrackModal() {
    if (!this.trackFormName) return;
    if (this.editingTrack) {
      this.editingTrack.name = this.trackFormName;
    } else {
      const newTrack = { id: Date.now(), name: this.trackFormName };
      this.tracks.push(newTrack);
      this.selectedTrack = newTrack;
    }
    this.trackModalOpen = false;
  }

  confirmDeleteTrack(id: number) { this.deleteTrackConfirmId = id; }

  deleteTrack() {
    this.tracks = this.tracks.filter(t => t.id !== this.deleteTrackConfirmId);
    if (this.selectedTrack.id === this.deleteTrackConfirmId && this.tracks.length > 0) {
      this.selectedTrack = this.tracks[0];
    }
    this.deleteTrackConfirmId = null;
  }

  // --- SCHEDULE LOGIC ---
  get groupedEvents() {
    // Зберігаємо порядок з масиву (не сортуємо по даті)
    // Це дозволяє drag між днями — користувач бачить подію в новій позиції
    const groups: { date: string; events: ScheduleEvent[] }[] = [];
    const seen = new Map<string, number>(); // date -> index в groups

    this.scheduleEvents.forEach(event => {
      const date = new Date(event.startTime).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      if (!seen.has(date)) {
        seen.set(date, groups.length);
        groups.push({ date, events: [] });
      }
      groups[seen.get(date)!].events.push(event);
    });

    return groups;
  }

  formatTime(datetime: string): string {
    return new Date(datetime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  openEventModal(event?: ScheduleEvent) {
    if (event) {
      this.editingEvent = event;
      const start = new Date(event.startTime);
      const end = new Date(event.endTime);
      this.eventForm = {
        ...event,
        startDate: start.toISOString().split('T')[0],
        startTimeOnly: start.toTimeString().slice(0, 5),
        endDate: end.toISOString().split('T')[0],
        endTimeOnly: end.toTimeString().slice(0, 5)
      };
    } else {
      this.editingEvent = null;
      this.eventForm = { type: 'general', startDate: '', startTimeOnly: '', endDate: '', endTimeOnly: '', title: '', description: '' };
    }
    this.eventModalOpen = true;
  }

  saveEventModal() {
    const newStart = `${this.eventForm.startDate}T${this.eventForm.startTimeOnly}`;
    const newEnd = `${this.eventForm.endDate}T${this.eventForm.endTimeOnly}`;

    if (this.editingEvent) {
      const index = this.scheduleEvents.findIndex(e => e.id === this.editingEvent!.id);
      this.scheduleEvents[index] = { ...this.scheduleEvents[index], ...this.eventForm, startTime: newStart, endTime: newEnd };
    } else {
      this.scheduleEvents.push({
        ...this.eventForm,
        startTime: newStart,
        endTime: newEnd,
        id: Date.now(),
        order: this.scheduleEvents.length
      });
    }

    // Сортуємо, щоб нова подія стала на місце за часом, і перевіряємо
    this.scheduleEvents.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    this.scheduleEvents.forEach((e, i) => e.order = i);
    this.validateScheduleTimes();
    this.eventModalOpen = false;
  }

  deleteEvent(id: number) {
    this.scheduleEvents = this.scheduleEvents.filter(e => e.id !== id);
    this.validateScheduleTimes();
  }

  notifyEvent(event: ScheduleEvent) { /* SignalR Trigger */ }

  // --- DRAG AND DROP (mouse-based, reliable in Angular) ---
  onMouseDown(event: MouseEvent, id: number) {
    // Тільки ліва кнопка
    if (event.button !== 0) return;
    this.dragStartY = event.clientY;
    this.draggedEventId = id;
    this.isDragging = false;
    event.preventDefault();
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (this.draggedEventId === null) return;
    if (!this.isDragging && Math.abs(event.clientY - this.dragStartY) > this.dragThreshold) {
      this.isDragging = true;
    }
    if (!this.isDragging) return;

    // Знаходимо event-row під курсором
    // getAttribute замість dataset — надійніше в Angular
    const elements = document.querySelectorAll('.event-row[data-event-id]');
    let foundId: number | null = null;
    elements.forEach((el: Element) => {
      const rect = el.getBoundingClientRect();
      if (event.clientY >= rect.top && event.clientY <= rect.bottom) {
        const idAttr = el.getAttribute('data-event-id');
        if (idAttr) {
          const id = parseInt(idAttr, 10);
          if (id !== this.draggedEventId) foundId = id;
        }
      }
    });
    this.dragOverEventId = foundId;
  }

  @HostListener('document:mouseup', ['$event'])
  onMouseUp(event: MouseEvent) {
    if (this.draggedEventId === null) return;

    if (this.isDragging && this.dragOverEventId !== null) {
      const draggedIndex = this.scheduleEvents.findIndex(e => e.id === this.draggedEventId);
      const targetIndex = this.scheduleEvents.findIndex(e => e.id === this.dragOverEventId);

      if (draggedIndex !== -1 && targetIndex !== -1) {
        const draggedItem = this.scheduleEvents.splice(draggedIndex, 1)[0];
        this.scheduleEvents.splice(targetIndex, 0, draggedItem);
        this.scheduleEvents.forEach((e, i) => e.order = i);

        this.validateScheduleTimes();
        const hasErrors = this.scheduleEvents.some(e => e.timeError);
        if (hasErrors) {
          this.showDragWarning = true;
          setTimeout(() => this.showDragWarning = false, 6000);
        }
      }
    }

    this.draggedEventId = null;
    this.dragOverEventId = null;
    this.isDragging = false;
  }

  // Залишаємо для сумісності (не використовуються)
  onDragStart(event: DragEvent, id: number) {}
  onDragOver(event: DragEvent, targetId: number) { event.preventDefault(); }
  onDragLeave(event: DragEvent) {}
  onDragEnd() {}
  onDrop(event: DragEvent, targetId: number) { event.preventDefault(); }

  // Валідація хронології — тільки в межах одного календарного дня
  validateScheduleTimes() {
    this.scheduleEvents.forEach(e => e.timeError = false);

    // Групуємо по даті (YYYY-MM-DD)
    const byDay = new Map<string, ScheduleEvent[]>();
    this.scheduleEvents.forEach(e => {
      const dayKey = e.startTime.split('T')[0]; // напр. '2026-06-15'
      if (!byDay.has(dayKey)) byDay.set(dayKey, []);
      byDay.get(dayKey)!.push(e);
    });

    // Для кожного дня перевіряємо порядок за часом
    byDay.forEach(dayEvents => {
      for (let i = 0; i < dayEvents.length - 1; i++) {
        const current = new Date(dayEvents[i].startTime).getTime();
        const next = new Date(dayEvents[i + 1].startTime).getTime();
        if (current > next) {
          dayEvents[i].timeError = true;
          dayEvents[i + 1].timeError = true;
        }
      }
    });
  }
}
