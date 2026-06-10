import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { InfoHelpService, ParticipantNotificationDto } from '../../../services/info-help.service';
import { TracksScheduleService } from '../../../services/tracks-schedule.service';
import { HackathonService, HackathonDetail } from '../../../services/hackathon.service';
import { SignalrService } from '../../../services/signalr.service';

export interface ScheduleEventDto {
  id: string;
  title: string;
  description?: string;
  eventType: string;
  startTime: string;
  endTime: string;
  order: number;
}

@Component({
  selector: 'app-info-help',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './info-help.component.html',
  styleUrls: ['./info-help.component.scss']
})
export class InfoHelpComponent implements OnInit, OnDestroy {
  hackathonId: string = '';
  themeColor: string = '#00FF66'; // Дефолтне значення, оновиться з бекенду

  activeTab: 'schedule' | 'announcements' | 'mentor' = 'schedule';

  helpRequestText: string = '';

  feed: ParticipantNotificationDto[] = [];
  schedule: ScheduleEventDto[] = [];

  private subs: Subscription[] = [];

  constructor(
    private route: ActivatedRoute,
    public infoHelpService: InfoHelpService,
    private scheduleService: TracksScheduleService,
    private hackathonService: HackathonService,
    private signalR: SignalrService
  ) {}

  ngOnInit() {
    this.subs.push(
      this.route.parent!.paramMap.subscribe(params => {
        this.hackathonId = params.get('id') || '';
        if (this.hackathonId) {
          this.loadData();
          // Одразу скидаємо лічильник, якщо зайшли на вкладку
          if (this.activeTab === 'announcements') {
            this.infoHelpService.markAllAsRead(this.hackathonId);
          }
        }
      })
    );

    this.subs.push(
      this.infoHelpService.feed$.subscribe(data => {
        this.feed = data;
      })
    );

    this.subs.push(
      this.signalR.scheduleUpdated$.subscribe(() => {
        if (this.hackathonId) {
          this.scheduleService.getSchedule(this.hackathonId).subscribe((data: any) => {
            this.schedule = data;
          });
        }
      })
    );

    this.subs.push(
      this.signalR.hackathonUpdated$.subscribe((updatedId) => {
        if (this.hackathonId === updatedId) {
          this.hackathonService.getHackathonDetails(this.hackathonId).subscribe({
            next: (detail: HackathonDetail) => {
              if (detail.themeColorHex) {
                this.themeColor = detail.themeColorHex;
              }
            }
          });
        }
      })
    );

    this.subs.push(
      this.route.queryParams.subscribe(params => {
        if (params['tab']) {
          this.activeTab = params['tab'] as 'schedule' | 'announcements' | 'mentor';
        }
        if (this.activeTab === 'announcements' && this.hackathonId) {
          this.infoHelpService.markAllAsRead(this.hackathonId);
        }
      })
    );
  }

  loadData() {
    this.hackathonService.getHackathonDetails(this.hackathonId).subscribe({
      next: (detail: HackathonDetail) => {
        if (detail.themeColorHex) {
          this.themeColor = detail.themeColorHex;
        }
      }
    });

    this.scheduleService.getSchedule(this.hackathonId).subscribe((data: any) => {
      this.schedule = data;
    });

    this.infoHelpService.fetchFeed(this.hackathonId).subscribe();
  }

  get announcements(): ParticipantNotificationDto[] {
    return [...this.feed]
      .filter(item => item.type !== 'HelpRequest' && item.type !== 'help_request')
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  getDisplayType(item: ParticipantNotificationDto): string {
    const type = (item.type || '').toLowerCase();

    if (type === 'helprequest' || type === 'help_request') {
      return item.isResolved ? 'Request Resolved' : 'Request Sent';
    }

    // Якщо є конкретний тег від організатора
    if (item.tag === 'Response') return 'Reply from Organizer';
    if (item.tag) return `Announcement: ${item.tag}`;

    // Дефолтні fallback-значення
    return item.isImportant ? 'Targeted Message' : 'General Announcement';
  }

  get importantAnnouncementsCount(): number {
    return this.announcements.filter(a => a.isImportant).length;
  }

  get activeRequest(): ParticipantNotificationDto | undefined {
    return this.feed.find(item => (item.type === 'HelpRequest' || item.type === 'help_request') && !item.isResolved);
  }

  get groupedSchedule(): { date: string, events: ScheduleEventDto[] }[] {
    const groups: { [key: string]: ScheduleEventDto[] } = {};

    this.schedule.forEach(event => {
      const dateKey = this.formatDate(event.startTime);
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(event);
    });

    return Object.keys(groups).map(key => ({
      date: key,
      events: groups[key].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    }));
  }

  submitHelpRequest() {
    if (!this.helpRequestText.trim()) return;

    this.infoHelpService.submitHelpRequest(this.hackathonId, this.helpRequestText).subscribe(() => {
      this.helpRequestText = '';
      this.switchTab('announcements'); // Перекидаємо одразу в стрічку, щоб бачити створений запит
    });
  }

  getEventTypeName(type: string): string {
    return type ? type.toLowerCase() : 'general';
  }

  formatTime(isoString: string): string {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  formatDate(isoString: string): string {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  formatTimestamp(isoString: string): string {
    if (!isoString) return '';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return this.formatDate(isoString);
  }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
  }

  switchTab(tab: 'schedule' | 'announcements' | 'mentor') {
    this.activeTab = tab;
    if (tab === 'announcements' && this.hackathonId) {
      this.infoHelpService.markAllAsRead(this.hackathonId);
    }
  }
}
