import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { TeamHubService, TeamHubCard, HackerProfileCard, MyMatchmakingRequests, IncomingJoinRequest } from '../../../services/team-hub.service';
import { SignalrService } from '../../../services/signalr.service';
import { TracksScheduleService, TrackDto } from '../../../services/tracks-schedule.service';
import { HackathonService } from '../../../services/hackathon.service'; // ДОДАНО ІМПОРТ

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
  themeColor: string = '#00FF66';

  // === СТАН ===
  hasTeam: boolean = false;
  isCaptain: boolean = false;
  activeTab: 'find-teams' | 'fellow-hackers' | 'my-requests' | 'my-team' | 'find-members' = 'find-teams';

  teams: TeamHubCard[] = [];
  fellowHackers: HackerProfileCard[] = [];
  myRequests: MyMatchmakingRequests = { invitations: [], sent: [] };
  incomingRequests: IncomingJoinRequest[] = [];
  myTeamDetails: any = null;

  realTracks: TrackDto[] = []; // РЕАЛЬНІ ТРЕКИ З БД

  // === ФІЛЬТРИ ===
  searchQuery: string = '';
  trackFilter: string = 'All Tracks';
  skillFilter: string = '';

  // === UI СТАН ===
  expandedCards: Set<string> = new Set();
  isCreateModalOpen = false;
  isEditModalOpen = false;
  isDeleteConfirmOpen = false;
  isRequestModalOpen = false;
  isProfileModalOpen = false;
  isInviteModalOpen = false; // НОВА МОДАЛКА

  selectedTeam: TeamHubCard | null = null;
  selectedProfile: any = null;
  requestMessage: string = '';

  selectedHackerId: string | null = null; // Для інвайту
  inviteMessage: string = ''; // Текст інвайту

  teamForm = { name: '', trackId: '', description: '', lookingForSkills: [] as string[] };
  skillInput: string = '';

  constructor(
    private route: ActivatedRoute,
    private teamHubService: TeamHubService,
    private tracksScheduleService: TracksScheduleService,
    private signalR: SignalrService,
    private hackathonService: HackathonService,
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.route.parent?.paramMap.subscribe(params => {
        const id = params.get('id');
        if (id) {
          this.hackathonId = id;
          this.loadThemeColor();
          this.loadTracks(); // Завантажуємо треки
          this.determineUserStatusAndLoadData();
          this.setupSignalR();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    if (this.myTeamDetails?.id) {
      this.signalR.leaveTeamGroup(this.myTeamDetails.id);
    }
  }

  private loadThemeColor() {
    this.hackathonService.getHackathonDetails(this.hackathonId).subscribe(details => {
      if (details && details.themeColorHex) {
        this.themeColor = details.themeColorHex;
      }
    });
  }

  loadTracks() {
    this.tracksScheduleService.getTracks(this.hackathonId).subscribe(data => {
      this.realTracks = data;
    });
  }

  determineUserStatusAndLoadData() {
    this.teamHubService.getMyTeamDetails(this.hackathonId).subscribe({
      next: (teamData) => {
        this.hasTeam = true;
        this.myTeamDetails = teamData;

        const me = teamData.members.find((m: any) => m.isCurrentUser);
        this.isCaptain = me?.role === 'Captain' || teamData.isCurrentUserCaptain;

        this.activeTab = 'my-team';
        this.signalR.joinTeamGroup(this.myTeamDetails.id);
        this.loadMyTeamData();
      },
      error: () => {
        this.hasTeam = false;
        this.isCaptain = false;
        if (this.myTeamDetails?.id) this.signalR.leaveTeamGroup(this.myTeamDetails.id);
        this.myTeamDetails = null;
        this.activeTab = 'find-teams';
        this.loadLoneWolfData();
      }
    });
  }

  loadLoneWolfData() {
    this.teamHubService.getOpenTeams(this.hackathonId).subscribe(data => this.teams = data);
    this.teamHubService.getLoneWolves(this.hackathonId).subscribe(data => this.fellowHackers = data);
    this.teamHubService.getMyRequests(this.hackathonId).subscribe(data => this.myRequests = data);
  }

  loadMyTeamData() {
    this.teamHubService.getLoneWolves(this.hackathonId).subscribe(data => this.fellowHackers = data);
    this.teamHubService.getIncomingRequests(this.hackathonId).subscribe(data => this.incomingRequests = data);
  }

  setupSignalR() {
    this.subs.add(this.signalR.hubTeamsListUpdated$.subscribe(() => {
      if (!this.hasTeam) this.teamHubService.getOpenTeams(this.hackathonId).subscribe(d => this.teams = d);
      this.teamHubService.getLoneWolves(this.hackathonId).subscribe(d => this.fellowHackers = d);
    }));

    this.subs.add(this.signalR.hubIncomingRequestReceived$.subscribe(() => {
      if (this.hasTeam) this.teamHubService.getIncomingRequests(this.hackathonId).subscribe(d => this.incomingRequests = d);
    }));

    this.subs.add(this.signalR.hubInvitationReceived$.subscribe(() => {
      if (!this.hasTeam) this.teamHubService.getMyRequests(this.hackathonId).subscribe(d => this.myRequests = d);
    }));

    this.subs.add(this.signalR.hubTeamMemberJoined$.subscribe(() => {
      this.determineUserStatusAndLoadData();
    }));

    this.subs.add(this.signalR.hubTeamSettingsUpdated$.subscribe(() => {
      if (this.hasTeam) this.determineUserStatusAndLoadData();
    }));

    this.subs.add(this.signalR.hubTeamMemberKicked$.subscribe(() => {
      if (this.hasTeam) this.determineUserStatusAndLoadData();
    }));

    this.subs.add(this.signalR.hubYouWereKicked$.subscribe(() => {
      alert("You have been removed from the team.");
      this.determineUserStatusAndLoadData();
    }));

    this.subs.add(this.signalR.hubTeamMemberLeft$.subscribe(() => {
      if (this.hasTeam) this.determineUserStatusAndLoadData();
    }));
  }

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

  // === ДІЇ З ЗАПИТАМИ ===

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
      this.loadLoneWolfData();
    });
  }

  // НОВЕ: Модалка запрошення
  openInviteModal(memberId: string) {
    this.selectedHackerId = memberId;
    this.inviteMessage = '';
    this.isInviteModalOpen = true;
  }

  confirmInviteHacker() {
    if (!this.selectedHackerId) return;
    this.teamHubService.inviteHacker(this.hackathonId, {
      teamId: this.selectedHackerId,
      message: this.inviteMessage
    }).subscribe(() => {
      this.isInviteModalOpen = false;
      this.selectedHackerId = null;
    });
  }

  cancelSentRequest(requestId: string) {
    this.teamHubService.cancelOrDeclineRequest(this.hackathonId, requestId).subscribe(() => this.loadLoneWolfData());
  }

  acceptInvitation(requestId: string) {
    this.teamHubService.hackerAcceptInvitation(this.hackathonId, requestId).subscribe(() => this.determineUserStatusAndLoadData());
  }

  declineInvitation(requestId: string) {
    this.teamHubService.cancelOrDeclineRequest(this.hackathonId, requestId).subscribe(() => this.loadLoneWolfData());
  }

  acceptIncomingRequest(requestId: string) {
    this.teamHubService.captainApproveRequest(this.hackathonId, requestId).subscribe(() => this.loadMyTeamData());
  }

  rejectIncomingRequest(requestId: string) {
    this.teamHubService.captainRejectRequest(this.hackathonId, requestId).subscribe(() => this.loadMyTeamData());
  }

  // === УПРАВЛІННЯ КОМАНДОЮ ===

  kickMember(memberId: string) {
    this.teamHubService.kickMember(this.hackathonId, memberId).subscribe(() => this.determineUserStatusAndLoadData());
  }

  leaveTeam() {
    this.teamHubService.leaveTeam(this.hackathonId).subscribe(() => {
      this.determineUserStatusAndLoadData();
    });
  }

  toggleRecruiting() {
    this.teamHubService.toggleRecruiting(this.hackathonId).subscribe();
    if (this.myTeamDetails) {
      this.myTeamDetails.isLookingForMembers = !this.myTeamDetails.isLookingForMembers;

      // Якщо набір закрили, а ми знаходимось на вкладці пошуку учасників — повертаємо на 'my-team'
      if (!this.myTeamDetails.isLookingForMembers && this.activeTab === 'find-members') {
        this.activeTab = 'my-team';
      }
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
    this.teamHubService.createTeam(this.hackathonId, {
      name: this.teamForm.name,
      trackId: this.teamForm.trackId, // ВИПРАВЛЕНО: Використовуємо реальний trackId
      description: this.teamForm.description,
      lookingForSkills: this.teamForm.lookingForSkills
    }).subscribe(() => {
      this.isCreateModalOpen = false;
      this.teamForm = { name: '', trackId: '', description: '', lookingForSkills: [] };
      this.determineUserStatusAndLoadData();
    });
  }

  openEditModal() {
    if (this.myTeamDetails) {
      // Шукаємо ID треку за його назвою (оскільки myTeamDetails віддає лише trackName)
      const currentTrack = this.realTracks.find(t => t.name === this.myTeamDetails.trackName);

      this.teamForm = {
        name: this.myTeamDetails.name,
        trackId: currentTrack ? currentTrack.id : '', // Підставляємо ID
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
      trackId: this.teamForm.trackId, // ВИПРАВЛЕНО: Використовуємо реальний trackId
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
    this.leaveTeam();
    this.isDeleteConfirmOpen = false;
  }

  viewProfile(request: any): void {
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
