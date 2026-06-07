import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { HackathonService } from '../../../services/hackathon.service';
import { SignalrService } from '../../../services/signalr.service';
import { TeamManagementService, TeamSummaryDto, LoneWolfDto, TeamMemberDto } from '../../../services/team-management.service';

@Component({
  selector: 'app-people-teams',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './people-teams.component.html',
  styleUrls: ['./people-teams.component.scss']
})
export class PeopleTeamsComponent implements OnInit, OnDestroy {
  activeTab: 'teams' | 'loneWolves' = 'teams';
  searchQuery: string = '';
  statusFilter: 'all' | 'approved' | 'pending' | 'rejected' = 'all';

  hackathonId: string | null = null;
  themeColor: string = '#00FF66';

  teams: TeamSummaryDto[] = [];
  loneWolves: LoneWolfDto[] = [];

  expandedTeams: Set<string> = new Set();
  activeReviewTeams: Set<string> = new Set();

  private subs: Subscription = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private teamManagementService: TeamManagementService,
    private hackathonService: HackathonService,
    private signalrService: SignalrService
  ) {}

  ngOnInit(): void {
    // Виправлення TS2322: додаємо ?? null
    this.hackathonId = this.route.parent?.snapshot.paramMap.get('id') ?? null;

    if (this.hackathonId) {
      this.loadHackathonTheme();
      this.loadData();
      this.setupSignalR();
    }

    // В методі ngOnInit():
    this.subs.add(
      this.signalrService.participantProfileUpdated$.subscribe(update => {
        // Шукаємо серед одинаків
        const wolf = this.loneWolves.find(w => w.memberId === update.memberId);
        if (wolf) {
          wolf.description = update.description;
          wolf.skills = update.skills;
          wolf.phoneNumber = update.phoneNumber;
        }

        // Шукаємо серед членів команд
        this.teams.forEach(team => {
          const member = team.members.find(m => m.memberId === update.memberId);
          if (member) {
            member.skills = update.skills;
            member.phoneNumber = update.phoneNumber;
          }
        });
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private loadHackathonTheme(): void {
    if (!this.hackathonId) return;
    this.subs.add(
      this.hackathonService.getHackathonDetails(this.hackathonId).subscribe({
        next: (detail) => {
          if (detail && detail.themeColorHex) {
            this.themeColor = detail.themeColorHex;
          }
        },
        error: (err) => console.error('Failed to load hackathon theme', err)
      })
    );
  }

  private loadData(): void {
    if (!this.hackathonId) return;
    this.subs.add(
      this.teamManagementService.getPeopleAndTeams(this.hackathonId).subscribe({
        next: (response) => {
          this.teams = response.teams;
          this.loneWolves = response.loneWolves;

          if (this.teams.length > 0) {
            this.expandedTeams.add(this.teams[0].id);
          }
        },
        error: (err) => console.error('Failed to load teams data', err)
      })
    );
  }

  private setupSignalR(): void {
    // 1. Слухаємо загальні оновлення хакатону (хтось приєднався, змінилась роль тощо)
    this.subs.add(
      this.signalrService.hackathonUpdated$.subscribe((id) => {
        if (id === this.hackathonId) {
          this.loadData(); // Перезавантажуємо списки
        }
      })
    );

    // 2. Слухаємо, коли хтось покинув хакатон
    this.subs.add(
      this.signalrService.userRemovedFromHackathon$.subscribe(({ hackathonId }) => {
        if (hackathonId === this.hackathonId) {
          this.loadData(); // Перезавантажуємо списки
        }
      })
    );

    // --- Ваші існуючі підписки нижче ---
    this.subs.add(
      this.signalrService.teamStatusUpdated$.subscribe(({ teamId, status }) => {
        const team = this.teams.find(t => t.id === teamId);
        if (team) {
          team.status = status as any;
        }
      })
    );

    this.subs.add(
      this.signalrService.participantCheckInUpdated$.subscribe(({ memberId, isPresent }) => {
        this.teams.forEach(team => {
          const member = team.members.find(m => m.memberId === memberId);
          if (member) {
            member.isPresent = isPresent;
            team.checkedInCount = team.members.filter(m => m.isPresent).length;
          }
        });
      })
    );
  }

  toggleTab(tab: 'teams' | 'loneWolves') {
    this.activeTab = tab;
    this.searchQuery = '';
  }

  toggleTeamExpansion(teamId: string) {
    if (this.expandedTeams.has(teamId)) {
      this.expandedTeams.delete(teamId);
    } else {
      this.expandedTeams.add(teamId);
    }
  }

  toggleReviewMode(teamId: string, event: Event) {
    event.stopPropagation();
    if (this.activeReviewTeams.has(teamId)) {
      this.activeReviewTeams.delete(teamId);
    } else {
      this.activeReviewTeams.add(teamId);
    }
  }

  getFilteredTeams(): TeamSummaryDto[] {
    let filtered = this.teams;
    if (this.statusFilter !== 'all') {
      filtered = filtered.filter(t => t.status === this.statusFilter);
    }
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(team =>
        team.name.toLowerCase().includes(query) ||
        team.trackName?.toLowerCase().includes(query) ||
        team.members.some(m => m.name.toLowerCase().includes(query))
      );
    }
    return filtered;
  }

  getFilteredLoneWolves(): LoneWolfDto[] {
    if (!this.searchQuery) return this.loneWolves;
    const query = this.searchQuery.toLowerCase();
    return this.loneWolves.filter(wolf =>
      wolf.name.toLowerCase().includes(query) ||
      wolf.skills.some(skill => skill.toLowerCase().includes(query))
    );
  }

  changeTeamStatus(team: TeamSummaryDto, newStatus: 'approved' | 'pending' | 'rejected', event: Event) {
    event.stopPropagation();
    if (!this.hackathonId) return;

    const oldStatus = team.status;
    team.status = newStatus;
    this.activeReviewTeams.delete(team.id);

    this.subs.add(
      this.teamManagementService.updateTeamStatus(this.hackathonId, team.id, newStatus).subscribe({
        error: (err) => {
          console.error('Error updating status', err);
          team.status = oldStatus;
        }
      })
    );
  }

  toggleCheckIn(member: TeamMemberDto, team: TeamSummaryDto) {
    if (!this.hackathonId) return;

    const newStatus = !member.isPresent;
    member.isPresent = newStatus;
    team.checkedInCount += newStatus ? 1 : -1;

    this.subs.add(
      this.teamManagementService.toggleCheckIn(this.hackathonId, member.memberId, newStatus).subscribe({
        error: (err) => {
          console.error('Error toggling check-in', err);
          member.isPresent = !newStatus;
          team.checkedInCount += !newStatus ? 1 : -1;
        }
      })
    );
  }

  notifyTeam(team: TeamSummaryDto, event: Event) {
    event.stopPropagation();
    alert(`Feature coming soon: Notify team ${team.name}`);
  }

  // --- Одинаки ---

  toggleContact(wolf: LoneWolfDto) {
    wolf.showContact = !wolf.showContact;
  }

  // ОНОВЛЕНИЙ МЕТОД
  copyToClipboard(wolf: LoneWolfDto, event: Event) {
    event.stopPropagation();
    navigator.clipboard.writeText(wolf.email).then(() => {
      wolf.isCopied = true;
      setTimeout(() => {
        wolf.isCopied = false;
      }, 2000);
    }).catch(err => {
      alert('Failed to copy email to clipboard.');
    });
  }
}
