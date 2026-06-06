import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { HelpDeskService, HelpRequestDto, AnnouncementDto } from '../../../services/help-desk.service';
import { TeamManagementService, TeamSummaryDto } from '../../../services/team-management.service';
import { HackathonService } from '../../../services/hackathon.service';

@Component({
  selector: 'app-help-desk',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './help-desk.component.html',
  styleUrls: ['./help-desk.component.scss']
})
export class HelpDeskComponent implements OnInit, OnDestroy {
  hackathonId: string = '';
  themeColor: string = '#00FF66'; // Значення за замовчуванням
  activeTab: 'requests' | 'announcements' = 'requests';
  requestFilter: 'active' | 'resolved' = 'active';

  // Дані з бекенду
  teams: TeamSummaryDto[] = [];
  requests: HelpRequestDto[] = [];
  announcements: AnnouncementDto[] = [];

  // Стейт форми анонсів
  announcementTag = "";
  announcementText = "";
  targetTeamId: string | null = null;

  // Стейт модалки відповіді
  replyModalOpen = false;
  replyingToRequest: HelpRequestDto | null = null;
  replyText = "";

  private subs: Subscription[] = [];

  constructor(
    private route: ActivatedRoute,
    private helpDeskService: HelpDeskService,
    private teamService: TeamManagementService,
    private hackathonService: HackathonService
  ) {}

  ngOnInit() {
    // 1. Отримуємо ID хакатону з батьківського роута (workspace-layout)
    this.subs.push(
      this.route.parent?.paramMap.subscribe(params => {
        const id = params.get('id');
        if (id) {
          this.hackathonId = id;
          this.loadData();
        }
      }) || new Subscription()
    );

    // 2. Підписуємося на реактивний стейт із сервісу
    this.subs.push(
      this.helpDeskService.requests$.subscribe(data => this.requests = data),
      this.helpDeskService.announcements$.subscribe(data => this.announcements = data)
    );
  }

  loadData() {
    this.helpDeskService.fetchRequests(this.hackathonId).subscribe();
    this.helpDeskService.fetchAnnouncements(this.hackathonId).subscribe();

    // Отримуємо список команд для випадаючого списку (targetTeam)
    this.teamService.getPeopleAndTeams(this.hackathonId).subscribe(res => this.teams = res.teams);

    // Отримуємо колір теми з налаштувань Хакатону
    this.hackathonService.getHackathonDetails(this.hackathonId).subscribe(res => {
      this.themeColor = res.themeColorHex || '#00FF66';
    });
  }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
  }

  // --- Гетери для відображення ---

  get filteredRequests() {
    return this.requestFilter === "active"
      ? this.requests.filter(r => !r.isResolved)
      : this.requests.filter(r => r.isResolved);
  }

  get openRequestsCount() {
    return this.requests.filter(r => !r.isResolved).length;
  }

  // --- Дії ---

  handleResolveRequest(requestId: string) {
    this.helpDeskService.resolveRequest(this.hackathonId, requestId).subscribe();
  }

  handleSendAnnouncement() {
    if (!this.announcementText.trim()) return;

    this.helpDeskService.sendAnnouncement(this.hackathonId, {
      tag: this.announcementTag || null,
      message: this.announcementText,
      targetTeamId: this.targetTeamId
    }).subscribe(() => {
      // Очищаємо форму після успішної відправки
      this.announcementText = "";
      this.announcementTag = "";
      this.targetTeamId = null;
    });
  }

  handleOpenReply(request: HelpRequestDto) {
    this.replyingToRequest = request;
    this.replyText = "";
    this.replyModalOpen = true;
  }

  handleSendReply() {
    if (!this.replyText.trim() || !this.replyingToRequest) return;

    this.helpDeskService.sendAnnouncement(this.hackathonId, {
      tag: "Response",
      message: this.replyText,
      targetTeamId: this.replyingToRequest.teamId
    }).subscribe(() => {
      this.replyText = "";
      this.replyModalOpen = false;
      this.replyingToRequest = null;
    });
  }

  formatTime(datetime: string) {
    const date = new Date(datetime);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  }
}
