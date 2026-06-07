import { Component, OnInit, HostListener, HostBinding, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarkdownModule, provideMarkdown } from 'ngx-markdown';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { TracksScheduleService, TrackDto, ScheduleEventDto } from '../../../services/tracks-schedule.service';
import { SignalrService } from '../../../services/signalr.service';
import { HackathonService } from '../../../services/hackathon.service';

export interface ScheduleEventUI extends ScheduleEventDto {
  timeError?: boolean;
}

@Component({
  selector: 'app-tracks-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, MarkdownModule],
  providers: [provideMarkdown()],
  templateUrl: './tracks-schedule.component.html',
  styleUrls: ['./tracks-schedule.component.scss']
})
export class TracksScheduleComponent implements OnInit, OnDestroy {
  @HostBinding('class.is-dragging') get draggingClass() { return this.isDragging; }

  hackathonId: string = '';
  activeTab: 'tracks' | 'schedule' = 'tracks';
  private subs: Subscription = new Subscription();

  // --- TRACKS ---
  tracks: TrackDto[] = [];
  selectedTrack: TrackDto | null = null;

  qualificationGuidelines = '';
  mainTaskGuidelines = '';
  qualDeadlineDate = '';
  qualDeadlineTime = '';

  showQualificationPreview = false;
  showMainPreview = false;

  isSavingTrack = false;
  trackModalOpen = false;
  editingTrack: TrackDto | null = null;
  trackFormName = '';
  deleteTrackConfirmId: string | null = null;

  // --- SCHEDULE ---
  scheduleEvents: ScheduleEventUI[] = [];
  eventModalOpen = false;
  editingEvent: ScheduleEventUI | null = null;
  eventForm: any = {};

  draggedEventId: string | null = null;
  dragOverEventId: string | null = null;
  showDragWarning = false;

  isDragging = false;
  private dragStartY = 0;
  private dragThreshold = 5;

  themeColor: string = '#00FF66';

  constructor(
    private route: ActivatedRoute,
    private tsService: TracksScheduleService,
    private signalR: SignalrService,
    private hackathonService: HackathonService
  ) {}

  ngOnInit(): void {
    this.hackathonId = this.route.snapshot.paramMap.get('id') || this.route.parent?.snapshot.paramMap.get('id') || '';

    if (this.hackathonId) {
      this.loadThemeColor();
      this.loadTracks();
      this.loadSchedule();
      this.setupSignalR();
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private loadThemeColor() {
    this.hackathonService.getHackathonDetails(this.hackathonId).subscribe(details => {
      if (details && details.themeColorHex) {
        this.themeColor = details.themeColorHex;
      }
    });
  }

  private loadTracks() {
    this.tsService.getTracks(this.hackathonId).subscribe(data => {
      this.tracks = data;
      if (this.tracks.length > 0 && !this.selectedTrack) {
        this.selectTrack(this.tracks[0]);
      } else if (this.selectedTrack) {
        const updated = this.tracks.find(t => t.id === this.selectedTrack!.id);
        if (updated) this.selectTrack(updated);
      }
    });
  }

  private loadSchedule() {
    this.tsService.getSchedule(this.hackathonId).subscribe(data => {
      this.scheduleEvents = data.map(e => ({ ...e, timeError: false }));
      // Сортуємо масив за Order (як він прийшов з БД)
      this.scheduleEvents.sort((a, b) => a.order - b.order);
      this.validateScheduleTimes();
    });
  }

  private setupSignalR() {
    this.subs.add(this.signalR.tracksUpdated$.subscribe(() => this.loadTracks()));
    this.subs.add(this.signalR.scheduleUpdated$.subscribe(() => this.loadSchedule()));

    this.subs.add(this.signalR.trackGuidelinesUpdated$.subscribe(trackId => {
      if (this.selectedTrack?.id === trackId) {
        this.loadTracks();
      }
    }));

    this.subs.add(this.signalR.eventNotificationReceived$.subscribe(data => {
      alert(data.message);
    }));
  }

  // --- РОБОТА З ТРЕКАМИ ---
  selectTrack(track: TrackDto) {
    this.selectedTrack = track;
    this.qualificationGuidelines = track.qualificationGuidelines || '';
    this.mainTaskGuidelines = track.mainTaskGuidelines || '';

    if (track.qualificationDeadline) {
      const dateObj = new Date(track.qualificationDeadline);
      this.qualDeadlineDate = dateObj.toISOString().split('T')[0];
      this.qualDeadlineTime = dateObj.toTimeString().slice(0, 5);
    } else {
      this.qualDeadlineDate = '';
      this.qualDeadlineTime = '';
    }
  }

  saveTrackGuidelines() {
    if (!this.selectedTrack) return;
    this.isSavingTrack = true;
    const deadlineISO = this.qualDeadlineDate && this.qualDeadlineTime ? `${this.qualDeadlineDate}T${this.qualDeadlineTime}:00Z` : null;

    const payload = {
      qualificationGuidelines: this.qualificationGuidelines,
      mainTaskGuidelines: this.mainTaskGuidelines,
      qualificationDeadline: deadlineISO
    };

    this.tsService.updateTrackGuidelines(this.hackathonId, this.selectedTrack.id, payload).subscribe({
      next: () => setTimeout(() => this.isSavingTrack = false, 800),
      error: () => this.isSavingTrack = false
    });
  }

  openTrackModal(track?: TrackDto) {
    this.editingTrack = track || null;
    this.trackFormName = track ? track.name : '';
    this.trackModalOpen = true;
  }

  saveTrackModal() {
    if (!this.trackFormName) return;
    if (this.editingTrack) {
      this.tsService.updateTrackName(this.hackathonId, this.editingTrack.id, this.trackFormName).subscribe(() => this.trackModalOpen = false);
    } else {
      this.tsService.createTrack(this.hackathonId, this.trackFormName).subscribe(newTrack => {
        this.tracks.push(newTrack);
        this.selectTrack(newTrack);
        this.trackModalOpen = false;
      });
    }
  }

  confirmDeleteTrack(id: string) { this.deleteTrackConfirmId = id; }

  deleteTrack() {
    if (!this.deleteTrackConfirmId) return;
    this.tsService.deleteTrack(this.hackathonId, this.deleteTrackConfirmId).subscribe(() => {
      if (this.selectedTrack?.id === this.deleteTrackConfirmId) this.selectedTrack = null;
      this.deleteTrackConfirmId = null;
      this.loadTracks();
    });
  }

  // --- РОБОТА З РОЗКЛАДОМ ---

  get groupedEvents() {
    const groupsMap = new Map<string, ScheduleEventUI[]>();

    // 1. Групуємо події по датах
    this.scheduleEvents.forEach(event => {
      const date = new Date(event.startTime).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      if (!groupsMap.has(date)) groupsMap.set(date, []);
      groupsMap.get(date)!.push(event);
    });

    const groups: { date: string; events: ScheduleEventUI[] }[] = [];

    // 2. Сортуємо ТІЛЬКИ ЗА ORDER всередині групи
    groupsMap.forEach((events, date) => {
      events.sort((a, b) => a.order - b.order);
      groups.push({ date, events });
    });

    // 3. Сортуємо самі групи (дні) хронологічно
    groups.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return groups;
  }

  formatTime(datetime: string): string {
    return new Date(datetime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  openEventModal(event?: ScheduleEventDto) {
    if (event) {
      this.editingEvent = event;
      const start = new Date(event.startTime);
      const end = new Date(event.endTime);
      this.eventForm = {
        title: event.title,
        description: event.description,
        type: event.eventType,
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
    const newStart = new Date(`${this.eventForm.startDate}T${this.eventForm.startTimeOnly}:00`).toISOString();
    const newEnd = new Date(`${this.eventForm.endDate}T${this.eventForm.endTimeOnly}:00`).toISOString();

    const payload = {
      title: this.eventForm.title,
      description: this.eventForm.description,
      eventType: this.eventForm.type,
      startTime: newStart,
      endTime: newEnd,
      order: this.editingEvent ? this.editingEvent.order : 9999 // Тимчасовий order
    };

    const request = this.editingEvent
      ? this.tsService.updateEvent(this.hackathonId, this.editingEvent.id, payload)
      : this.tsService.createEvent(this.hackathonId, payload);

    request.subscribe(() => {
      this.eventModalOpen = false;
      // Після збереження події, завантажуємо новий список і АВТОМАТИЧНО СОРТУЄМО ЙОГО
      this.tsService.getSchedule(this.hackathonId).subscribe(data => {
        this.scheduleEvents = data.map(e => ({ ...e, timeError: false }));
        this.autoSortAndSaveOrder();
      });
    });
  }

  // 💡 Ця функція бере всі події, ідеально сортує їх по часу,
  // переписує їм order (1, 2, 3...) і зберігає в БД.
  private autoSortAndSaveOrder() {
    this.scheduleEvents.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    this.scheduleEvents.forEach((e, i) => e.order = i);

    const orderPayload = this.scheduleEvents.map(e => ({ eventId: e.id, newOrder: e.order }));
    this.tsService.reorderSchedule(this.hackathonId, orderPayload).subscribe(() => {
      this.validateScheduleTimes(); // Знімає червоні підсвітки, бо тепер все ідеально
    });
  }

  deleteEvent(id: string) {
    this.tsService.deleteEvent(this.hackathonId, id).subscribe();
  }

  notifyEvent(event: ScheduleEventDto) {
    alert("Notification sent!");
  }

  // --- DRAG AND DROP ---
  onMouseDown(event: MouseEvent, id: string) {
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

    const elements = document.querySelectorAll('.event-row[data-event-id]');
    let foundId: string | null = null;
    elements.forEach((el: Element) => {
      const rect = el.getBoundingClientRect();
      if (event.clientY >= rect.top && event.clientY <= rect.bottom) {
        const idAttr = el.getAttribute('data-event-id');
        if (idAttr && idAttr !== this.draggedEventId) foundId = idAttr;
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

        // Змінюємо порядок
        this.scheduleEvents.forEach((e, i) => e.order = i);

        // Відправляємо новий порядок на бекенд (АВТОСОРТУВАННЯ ТУТ НЕ ВИКЛИКАЄТЬСЯ)
        const orderPayload = this.scheduleEvents.map(e => ({ eventId: e.id, newOrder: e.order }));
        this.tsService.reorderSchedule(this.hackathonId, orderPayload).subscribe();

        // Одразу перевіряємо, чи не виникло часових парадоксів
        this.validateScheduleTimes();
        if (this.scheduleEvents.some((e: any) => e.timeError)) {
          this.showDragWarning = true;
          setTimeout(() => this.showDragWarning = false, 6000);
        }
      }
    }

    this.draggedEventId = null;
    this.dragOverEventId = null;
    this.isDragging = false;
  }

  validateScheduleTimes() {
    this.scheduleEvents.forEach((e: any) => e.timeError = false);
    const byDay = new Map<string, ScheduleEventUI[]>();

    this.scheduleEvents.forEach(e => {
      const dayKey = e.startTime.split('T')[0];
      if (!byDay.has(dayKey)) byDay.set(dayKey, []);
      byDay.get(dayKey)!.push(e);
    });

    byDay.forEach(dayEvents => {
      // Спочатку сортуємо по order, щоб бачити, як вони лежать візуально
      dayEvents.sort((a, b) => a.order - b.order);

      for (let i = 0; i < dayEvents.length - 1; i++) {
        const current = new Date(dayEvents[i].startTime).getTime();
        const next = new Date(dayEvents[i + 1].startTime).getTime();

        // Якщо візуально поточна подія йде ПІСЛЯ наступної по часу - це помилка
        if (current > next) {
          (dayEvents[i] as any).timeError = true;
          (dayEvents[i + 1] as any).timeError = true;
        }
      }
    });
  }
}
