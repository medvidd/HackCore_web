import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  TeamHubService,
  TeamHubCard,
  HackerProfileCard,
  MyMatchmakingRequests,
  IncomingJoinRequest
} from '../../../services/team-hub.service';
import { SignalrService } from '../../../services/signalr.service';

@Component({
  selector: 'app-team-hub',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './team-hub.component.html',
  styleUrls: ['./team-hub.component.scss']
})
export class TeamHubComponent implements OnInit, OnDestroy {
  hackathonId: string = '';
  private subs: Subscription = new Subscription();

  // === СТАН КОРИСТУВАЧА ===
  hasTeam: boolean = false;
  isCaptain: boolean = false;
  activeTab: 'find-teams' | 'fellow-hackers' | 'my-requests' | 'my-team' | 'find-members' = 'find-teams';

  // === ДАНІ З API ===
  teams: TeamHubCard[] = [];
  fellowHackers: HackerProfileCard[] = [];
  myRequests: MyMatchmakingRequests = { invitations: [], sent: [] };
  incomingRequests: IncomingJoinRequest[] = [];
  myTeamDetails: any = null; // Деталі власної команди

  // === ФІЛЬТРИ ===
  searchQuery: string = '';
  trackFilter: string = 'All Tracks';
  skillFilter: string = '';
  mockTracks: string[] = ['All Tracks', 'Artificial Intelligence', 'Blockchain & Web3', 'Sustainability', 'HealthTech', 'FinTech'];

  // === UI СТАН ===
  expandedCards: Set<string> = new Set();
  isCreateModalOpen = false;
  isEditModalOpen = false;
  isDeleteConfirmOpen = false;
  isRequestModalOpen = false;
  isProfileModalOpen = false;

  selectedTeam: TeamHubCard | null = null;
  selectedProfile: any = null;
  requestMessage: string = '';

  teamForm = { name: '', track: '', description: '', lookingForSkills: [] as string[] };
  skillInput: string = '';

  constructor(
    private route: ActivatedRoute,
    private teamHubService: TeamHubService,
    private signalR: SignalrService
  ) {}

  ngOnInit(): void {
    this.hackathonId = this.route.snapshot.paramMap.get('id') || '';
    this.determineUserStatusAndLoadData();
    this.setupSignalR();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  // === ІНІЦІАЛІЗАЦІЯ ТА ЗАВАНТАЖЕННЯ ДАНИХ ===

  determineUserStatusAndLoadData() {
    this.teamHubService.getMyTeamDetails(this.hackathonId).subscribe({
      next: (teamData) => {
        this.hasTeam = true;
        this.myTeamDetails = teamData;

        const me = teamData.members.find((m: any) => m.isCurrentUser);
        this.isCaptain = me?.role === 'Captain' || teamData.isCurrentUserCaptain;

        this.activeTab = 'my-team';

        // ДОДАНО: Підключаємось до SignalR групи нашої команди!
        this.signalR.joinTeamGroup(this.myTeamDetails.id);

        this.loadCaptainData(); // (або loadMyTeamData, якщо ви перейменували)
      },
      error: () => {
        this.hasTeam = false;
        this.isCaptain = false;
        this.activeTab = 'find-teams';

        // ДОДАНО: Якщо вийшли з команди - відключаємось від групи
        if (this.myTeamDetails?.id) {
          this.signalR.leaveTeamGroup(this.myTeamDetails.id);
        }
        this.myTeamDetails = null;

        this.loadLoneWolfData();
      }
    });
  }

  loadLoneWolfData() {
    this.teamHubService.getOpenTeams(this.hackathonId).subscribe(data => this.teams = data);
    this.teamHubService.getLoneWolves(this.hackathonId).subscribe(data => this.fellowHackers = data);
    this.teamHubService.getMyRequests(this.hackathonId).subscribe(data => this.myRequests = data);
  }

  loadCaptainData() {
    this.teamHubService.getLoneWolves(this.hackathonId).subscribe(data => this.fellowHackers = data);

    // Тепер заявки завантажуються для всіх учасників команди, а не лише для капітана
    this.teamHubService.getIncomingRequests(this.hackathonId).subscribe(data => this.incomingRequests = data);
  }

  // === SIGNALR ПІДПИСКИ ===

  setupSignalR() {
    // Хтось створив команду, змінив налаштування, або вийшов з команди
    this.subs.add(this.signalR.hubTeamsListUpdated$.subscribe(() => {
      if (!this.hasTeam) this.teamHubService.getOpenTeams(this.hackathonId).subscribe(d => this.teams = d);
      this.teamHubService.getLoneWolves(this.hackathonId).subscribe(d => this.fellowHackers = d);
    }));

    // Прийшла нова заявка (для капітана)
    this.subs.add(this.signalR.hubIncomingRequestReceived$.subscribe(() => {
      if (this.isCaptain) this.teamHubService.getIncomingRequests(this.hackathonId).subscribe(d => this.incomingRequests = d);
    }));

    // Прийшло нове запрошення / зміна статусу запиту (для одинака)
    this.subs.add(this.signalR.hubInvitationReceived$.subscribe(() => {
      if (!this.hasTeam) this.teamHubService.getMyRequests(this.hackathonId).subscribe(d => this.myRequests = d);
    }));

    // Хтось приєднався до команди
    this.subs.add(this.signalR.hubTeamMemberJoined$.subscribe(() => {
      this.determineUserStatusAndLoadData(); // Перезавантажуємо стан команди
    }));

    // Налаштування команди змінено
    this.subs.add(this.signalR.hubTeamSettingsUpdated$.subscribe(() => {
      if (this.hasTeam) this.determineUserStatusAndLoadData();
    }));

    // Когось вигнали
    this.subs.add(this.signalR.hubTeamMemberKicked$.subscribe(() => {
      if (this.hasTeam) this.determineUserStatusAndLoadData();
    }));

    // Нас вигнали
    this.subs.add(this.signalR.hubYouWereKicked$.subscribe(() => {
      alert("You have been removed from the team.");
      this.hasTeam = false;
      this.isCaptain = false;
      this.myTeamDetails = null;
      this.activeTab = 'find-teams';
      this.loadLoneWolfData();
    }));

    // Хтось вийшов сам
    this.subs.add(this.signalR.hubTeamMemberLeft$.subscribe(() => {
      if (this.hasTeam) this.determineUserStatusAndLoadData();
    }));
  }

  // === ФІЛЬТРИ ===

  get filteredTeams(): TeamHubCard[] {
    return this.teams.filter(team => {
      const matchesTrack = this.trackFilter === 'All Tracks' || team.trackName === this.trackFilter;
      const matchesSearch = team.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (team.description && team.description.toLowerCase().includes(this.searchQuery.toLowerCase()));
      const matchesSkill = !this.skillFilter || team.lookingForSkills.some(s => s.toLowerCase().includes(this.skillFilter.toLowerCase()));
      return matchesTrack && matchesSearch && matchesSkill;
    });
  }

  get filteredHackers(): HackerProfileCard[] {
    return this.fellowHackers.filter(h => {
      const name = `${h.firstName} ${h.lastName}`.toLowerCase();
      const matchesSearch = name.includes(this.searchQuery.toLowerCase());
      const matchesSkill = !this.skillFilter || h.skills.some(s => s.toLowerCase().includes(this.skillFilter.toLowerCase()));
      return matchesSearch && matchesSkill;
    });
  }

  setTab(tab: any) { this.activeTab = tab; }

  toggleCardExpansion(id: string) {
    if (this.expandedCards.has(id)) this.expandedCards.delete(id);
    else this.expandedCards.add(id);
  }

  calculateAge(birthday: string | null | undefined): number | null {
    if (!birthday) return null;
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) { age--; }
    return age;
  }

  // === ДІЇ З ЗАПИТАМИ (MATCHMAKING) ===

  openJoinModal(team: TeamHubCard) {
    this.selectedTeam = team;
    this.requestMessage = '';
    this.isRequestModalOpen = true;
  }

  sendJoinRequest() {
    if (!this.selectedTeam) return;
    this.teamHubService.sendJoinRequest(this.hackathonId, {
      teamId: this.selectedTeam.id,
      message: this.requestMessage
    }).subscribe(() => {
      this.isRequestModalOpen = false;
      this.loadLoneWolfData(); // Оновлюємо списки
    });
  }

  cancelSentRequest(requestId: string) {
    this.teamHubService.cancelOrDeclineRequest(this.hackathonId, requestId).subscribe(() => {
      this.loadLoneWolfData();
    });
  }

  acceptInvitation(requestId: string) {
    this.teamHubService.hackerAcceptInvitation(this.hackathonId, requestId).subscribe(() => {
      this.determineUserStatusAndLoadData(); // Перезавантажує все, покаже My Team
    });
  }

  declineInvitation(requestId: string) {
    this.teamHubService.cancelOrDeclineRequest(this.hackathonId, requestId).subscribe(() => {
      this.loadLoneWolfData();
    });
  }

  acceptIncomingRequest(requestId: string) {
    // Капітан схвалює запит (перетворює на запрошення)
    this.teamHubService.captainApproveRequest(this.hackathonId, requestId).subscribe(() => {
      this.loadCaptainData(); // Оновлює список запитів
    });
  }

  inviteHacker(memberId: string) {
    if (confirm('Are you sure you want to invite this hacker to your team?')) {
      this.teamHubService.inviteHacker(this.hackathonId, { teamId: memberId }).subscribe(() => {
        alert('Invitation sent successfully!');
      });
    }
  }

  rejectIncomingRequest(requestId: string) {
    this.teamHubService.captainRejectRequest(this.hackathonId, requestId).subscribe(() => {
      this.loadCaptainData();
    });
  }

  // === УПРАВЛІННЯ КОМАНДОЮ ===

  kickMember(memberId: string) {
    this.teamHubService.kickMember(this.hackathonId, memberId).subscribe(() => {
      this.determineUserStatusAndLoadData();
    });
  }

  leaveTeam() {
    this.teamHubService.leaveTeam(this.hackathonId).subscribe(() => {
      this.hasTeam = false;
      this.isCaptain = false;
      this.myTeamDetails = null;
      this.activeTab = 'find-teams';
      this.loadLoneWolfData();
    });
  }

  toggleRecruiting() {
    this.teamHubService.toggleRecruiting(this.hackathonId).subscribe();
    // Оптимістичне оновлення UI
    if (this.myTeamDetails) {
      this.myTeamDetails.isLookingForMembers = !this.myTeamDetails.isLookingForMembers;
    }
  }

  // === МОДАЛКИ СТВОРЕННЯ / РЕДАГУВАННЯ ===

  addSkillToForm() {
    const s = this.skillInput.trim();
    if (s && !this.teamForm.lookingForSkills.includes(s)) {
      this.teamForm.lookingForSkills.push(s);
      this.skillInput = '';
    }
  }

  removeSkillFromForm(skill: string) {
    this.teamForm.lookingForSkills = this.teamForm.lookingForSkills.filter(s => s !== skill);
  }

  createTeam() {
    // В ідеалі TrackId треба брати з випадаючого списку реальних треків
    // Поки беремо заглушку або шукаємо спосіб вибрати Guid
    this.teamHubService.createTeam(this.hackathonId, {
      name: this.teamForm.name,
      trackId: '00000000-0000-0000-0000-000000000000', // TODO: Замінити на реальний TrackId з форми
      description: this.teamForm.description,
      lookingForSkills: this.teamForm.lookingForSkills
    }).subscribe(() => {
      this.isCreateModalOpen = false;
      this.teamForm = { name: '', track: '', description: '', lookingForSkills: [] };
      this.determineUserStatusAndLoadData(); // Завантажить сторінку команди
    });
  }

  openEditModal() {
    if (this.myTeamDetails) {
      this.teamForm = {
        name: this.myTeamDetails.name,
        track: this.myTeamDetails.trackName,
        description: this.myTeamDetails.description || '',
        lookingForSkills: [...this.myTeamDetails.lookingForSkills]
      };
      this.skillInput = '';
      this.isEditModalOpen = true;
    }
  }

  saveTeamEdits() {
    this.teamHubService.updateTeamSettings(this.hackathonId, {
      name: this.teamForm.name,
      trackId: '00000000-0000-0000-0000-000000000000', // TODO: Взяти з форми
      description: this.teamForm.description,
      lookingForSkills: this.teamForm.lookingForSkills
    }).subscribe(() => {
      this.isEditModalOpen = false;
      this.determineUserStatusAndLoadData();
    });
  }

  openDeleteConfirm() {
    this.isEditModalOpen = false;
    this.isDeleteConfirmOpen = true;
  }

  confirmDeleteTeam() {
    // Виклик leaveTeam якщо ти капітан і залишився сам - видаляє команду
    this.leaveTeam();
    this.isDeleteConfirmOpen = false;
  }

  // === ПЕРЕГЛЯД ПРОФІЛЮ ===

  viewProfile(request: any): void {
    // Підлаштовуємо дані під єдиний інтерфейс модалки
    this.selectedProfile = {
      firstName: request.userName ? request.userName.split(' ')[0] : request.firstName,
      lastName: request.userName ? request.userName.split(' ')[1] : request.lastName,
      email: request.userEmail || request.email,
      phoneNumber: request.userPhoneNumber || request.phoneNumber,
      birthday: request.userBirthday || request.birthday,
      skills: request.userSkills || request.skills,
      description: request.userDescription || request.description
    };
    this.isProfileModalOpen = true;
  }
}
