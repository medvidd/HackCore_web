import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface TeamMember { id: number; name: string; role: string; skills: string[]; email: string; description: string; phoneNumber?: string; birthday?: string; }
interface Team { id: number; name: string; track: string; captain: string; captainId: number; memberCount: number; maxMembers: number; description: string; lookingForSkills: string[]; isLookingForMembers: boolean; members: TeamMember[]; }
interface Hacker { id: number; firstName: string; lastName: string; email: string; phoneNumber?: string; birthday?: string; skills: string[]; description: string; preferredTracks: string[]; }

@Component({
  selector: 'app-team-hub',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './team-hub.component.html',
  styleUrls: ['./team-hub.component.scss']
})
export class TeamHubComponent implements OnInit {
  // === СТАН КОРИСТУВАЧА ===
  hasTeam: boolean = false;
  isCaptain: boolean = false;
  activeTab: 'find-teams' | 'fellow-hackers' | 'my-requests' | 'my-team' | 'find-members' = 'find-teams';

  // === ФІЛЬТРИ ===
  searchQuery: string = '';
  trackFilter: string = 'All Tracks';
  skillFilter: string = '';
  mockTracks: string[] = ['All Tracks', 'Artificial Intelligence', 'Blockchain & Web3', 'Sustainability', 'HealthTech', 'FinTech'];

  // === UI СТАН ===
  expandedCards: Set<number> = new Set();
  isCreateModalOpen = false;
  isEditModalOpen = false;
  isDeleteConfirmOpen = false;
  isRequestModalOpen = false;
  isProfileModalOpen = false;

  selectedTeam: Team | null = null;
  selectedProfile: Hacker | null = null;
  requestMessage: string = '';

  // === ДАНІ (Mock) ===
  mockTeams: Team[] = [
    {
      id: 1, name: 'AI Innovators', track: 'Artificial Intelligence', captain: 'Sarah Johnson', captainId: 1, memberCount: 3, maxMembers: 5,
      description: 'Looking for backend developers and ML specialists to build an AI-powered healthcare solution.',
      lookingForSkills: ['Python', 'TensorFlow', 'FastAPI', 'PostgreSQL'], isLookingForMembers: true,
      members: [
        { id: 1, name: 'Sarah Johnson', role: 'Captain', skills: ['Python', 'Machine Learning'], email: 'sarah@example.com', description: 'AI researcher and backend architect. Leading the vision for our healthcare platform.', phoneNumber: '+380 50 111 2233' },
        { id: 2, name: 'Mike Chen', role: 'Member', skills: ['React', 'TypeScript'], email: 'mike@example.com', description: 'Frontend wizard creating seamless user experiences. Passionate about accessibility.' },
        { id: 3, name: 'Lisa Park', role: 'Member', skills: ['UI/UX Design', 'Figma'], email: 'lisa@example.com', description: 'Product designer focusing on human-centered healthcare interfaces.', birthday: '1999-04-12' }
      ]
    },
    {
      id: 2, name: 'Blockchain Squad', track: 'Blockchain & Web3', captain: 'Alex Rivera', captainId: 4, memberCount: 2, maxMembers: 4,
      description: 'Building a decentralized voting platform. Need smart contract developers.',
      lookingForSkills: ['Solidity', 'Web3.js', 'Node.js'], isLookingForMembers: true,
      members: [
        { id: 4, name: 'Alex Rivera', role: 'Captain', skills: ['Solidity', 'Blockchain'], email: 'alex@example.com', description: 'Web3 enthusiast and smart contract auditor.' },
        { id: 5, name: 'Emma Davis', role: 'Member', skills: ['React', 'Web3'], email: 'emma@example.com', description: 'Connecting the blockchain to the frontend. Web3.js expert.' }
      ]
    },
    {
      id: 3, name: 'Climate Coders', track: 'Sustainability', captain: 'David Kim', captainId: 6, memberCount: 1, maxMembers: 5,
      description: 'Creating tools to track carbon footprint. Looking for one more data scientist.',
      lookingForSkills: ['Python', 'Data Science', 'Pandas'], isLookingForMembers: true,
      members: [
        { id: 6, name: 'David Kim', role: 'Captain', skills: ['Python', 'Data Science'], email: 'david@example.com', description: 'Environmental scientist turned coder.' }
      ]
    }
  ];

  mockFellowHackers: Hacker[] = [
    { id: 10, firstName: 'Jordan', lastName: 'Taylor', email: 'jordan@example.com', phoneNumber: '+380 50 123 4567', birthday: '2001-05-14', skills: ['React', 'Node.js', 'MongoDB', 'GraphQL'], description: 'Full-stack developer with 5 years experience. Interested in AI and sustainability projects. Love working on impactful solutions that make a difference.', preferredTracks: ['Artificial Intelligence', 'Sustainability'] },
    { id: 11, firstName: 'Casey', lastName: 'Morgan', email: 'casey@example.com', phoneNumber: '+380 67 987 6543', birthday: '1998-11-20', skills: ['Python', 'TensorFlow', 'PyTorch', 'Data Science'], description: 'ML engineer passionate about healthcare applications. Looking for an ambitious team to build great products together and win the hackathon. I have prior experience with large scale data processing.', preferredTracks: ['Artificial Intelligence', 'HealthTech'] },
    { id: 12, firstName: 'Sam', lastName: 'Wilson', email: 'sam@example.com', skills: ['Solidity', 'Ethereum', 'Smart Contracts', 'Web3.js'], description: 'Blockchain developer looking to join an innovative Web3 team.', preferredTracks: ['Blockchain & Web3'] },
    { id: 13, firstName: 'Alex', lastName: 'Brown', email: 'alex@example.com', birthday: '2003-02-10', skills: ['UI/UX Design', 'Figma', 'Adobe XD', 'Prototyping'], description: 'Product designer with expertise in creating user-centered experiences.', preferredTracks: ['Any'] }
  ];

  myRequests = {
    sent: [
      { id: 1, teamName: 'AI Innovators', status: 'pending', message: 'Hi! I have backend experience and would love to join.' },
      { id: 2, teamName: 'Blockchain Squad', status: 'rejected', message: 'Interested in Web3 development!' }
    ],
    invitations: [
      { id: 3, teamName: 'Climate Coders', teamCaptain: 'David Kim', message: "We saw your profile and think you'd be a great fit for our data science needs!" }
    ]
  };

  incomingRequests = [
    { id: 1, userId: 101, userName: 'Taylor Smith', userEmail: 'taylor@example.com', userPhoneNumber: '+380 99 000 1111', userSkills: ['Python', 'FastAPI', 'PostgreSQL'], userDescription: 'Backend engineer focused on scalable architectures. I love building APIs and optimizing databases.', message: 'Hi! I have 3 years of backend experience and would love to join your team.' },
    { id: 2, userId: 102, userName: 'Morgan Lee', userEmail: 'morgan@example.com', userBirthday: '2000-08-22', userSkills: ['TensorFlow', 'PyTorch', 'ML'], userDescription: 'AI enthusiast with hands-on experience in computer vision and NLP models.', message: 'Experienced ML engineer here. Your project sounds exciting!' }
  ];

  myTeamDetails: Team | null = null;

  teamForm = { name: '', track: '', description: '', lookingForSkills: [] as string[] };
  skillInput: string = '';

  ngOnInit(): void {
    if (this.hasTeam) {
      this.myTeamDetails = this.mockTeams[0];
      this.activeTab = 'my-team';
    }
  }

  calculateAge(birthday: string | undefined): number | null {
    if (!birthday) return null;
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) { age--; }
    return age;
  }

  get filteredTeams(): Team[] {
    return this.mockTeams.filter(team => {
      if (!team.isLookingForMembers) return false;
      const matchesTrack = this.trackFilter === 'All Tracks' || team.track === this.trackFilter;
      const matchesSearch = team.name.toLowerCase().includes(this.searchQuery.toLowerCase()) || team.description.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesSkill = !this.skillFilter || team.lookingForSkills.some(s => s.toLowerCase().includes(this.skillFilter.toLowerCase()));
      return matchesTrack && matchesSearch && matchesSkill;
    });
  }

  get filteredHackers(): Hacker[] {
    return this.mockFellowHackers.filter(h => {
      const name = `${h.firstName} ${h.lastName}`.toLowerCase();
      const matchesSearch = name.includes(this.searchQuery.toLowerCase());
      const matchesSkill = !this.skillFilter || h.skills.some(s => s.toLowerCase().includes(this.skillFilter.toLowerCase()));
      return matchesSearch && matchesSkill;
    });
  }

  setTab(tab: any) { this.activeTab = tab; }

  toggleCardExpansion(id: number) {
    if (this.expandedCards.has(id)) this.expandedCards.delete(id);
    else this.expandedCards.add(id);
  }

  openJoinModal(team: Team) {
    this.selectedTeam = team;
    this.requestMessage = '';
    this.isRequestModalOpen = true;
  }

  sendJoinRequest() {
    this.isRequestModalOpen = false;
  }

  cancelSentRequest(id: number) {
    this.myRequests.sent = this.myRequests.sent.filter(req => req.id !== id);
  }

  // === ЛОГІКА ПРИЙНЯТТЯ ІНВАЙТУ (TASK 2) ===
  acceptInvitation(id: number) {
    this.myRequests.invitations = this.myRequests.invitations.filter(i => i.id !== id);

    // Встановлюємо статус що ми в команді, але НЕ капітан
    this.hasTeam = true;
    this.isCaptain = false;

    // Присвоюємо мокову команду (Climate Coders)
    this.myTeamDetails = this.mockTeams.find(t => t.name === 'Climate Coders') || this.mockTeams[2];

    // Додаємо себе як Member до команди абиUI оновився
    this.myTeamDetails.members.push({
      id: 999, // Мій моковий ID
      name: 'Me (You)',
      role: 'Member',
      email: 'myemail@example.com',
      description: 'I am a passionate hacker ready to build great things!',
      skills: ['Angular', 'TypeScript']
    });
    this.myTeamDetails.memberCount++;

    this.myRequests.invitations = [];
    this.myRequests.sent = [];
    // Перемикаємось на вкладку My Team
    this.activeTab = 'my-team';
  }

  declineInvitation(id: number) {
    this.myRequests.invitations = this.myRequests.invitations.filter(i => i.id !== id);
  }

  acceptIncomingRequest(id: number) {
    const request = this.incomingRequests.find(r => r.id === id);
    if (request && this.myTeamDetails) {
      this.myTeamDetails.members.push({
        id: request.userId,
        name: request.userName,
        role: 'Member',
        email: request.userEmail,
        description: request.userDescription || 'No description provided.',
        skills: request.userSkills,
        phoneNumber: request.userPhoneNumber,
        birthday: request.userBirthday
      });
      this.myTeamDetails.memberCount++;
    }
    this.incomingRequests = this.incomingRequests.filter(r => r.id !== id);
  }

  rejectIncomingRequest(id: number) {
    this.incomingRequests = this.incomingRequests.filter(r => r.id !== id);
  }

  // === ЛОГІКА ВИГНАННЯ УЧАСНИКА (TASK 1) ===
  kickMember(memberId: number) {
    if (this.myTeamDetails) {
      this.myTeamDetails.members = this.myTeamDetails.members.filter(m => m.id !== memberId);
      this.myTeamDetails.memberCount--;
    }
  }

  viewProfile(request: any): void {
    this.selectedProfile = {
      id: request.userId || 0,
      firstName: request.userName.split(' ')[0],
      lastName: request.userName.split(' ')[1] || '',
      email: request.userEmail,
      phoneNumber: request.userPhoneNumber,
      birthday: request.userBirthday,
      skills: request.userSkills,
      description: request.userDescription || 'No description provided.',
      preferredTracks: []
    };
    this.isProfileModalOpen = true;
  }

  leaveTeam() {
    this.hasTeam = false;
    this.isCaptain = false;
    this.myTeamDetails = null;
    this.activeTab = 'find-teams';
  }

  toggleRecruiting() {
    if (this.myTeamDetails) {
      this.myTeamDetails.isLookingForMembers = !this.myTeamDetails.isLookingForMembers;
    }
  }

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
    this.hasTeam = true;
    this.isCaptain = true;
    this.myTeamDetails = {
      id: 99, name: this.teamForm.name, track: this.teamForm.track, captain: 'Me', captainId: 0, memberCount: 1, maxMembers: 5, description: this.teamForm.description, lookingForSkills: [...this.teamForm.lookingForSkills], isLookingForMembers: true,
      members: [{id: 0, name: 'Me (You)', role: 'Captain', email: 'me@ex.com', description: 'Team founder.', skills: []}]
    };
    this.activeTab = 'my-team';
    this.isCreateModalOpen = false;
    this.teamForm = { name: '', track: '', description: '', lookingForSkills: [] };
  }

  openEditModal() {
    if (this.myTeamDetails) {
      this.teamForm = {
        name: this.myTeamDetails.name,
        track: this.myTeamDetails.track,
        description: this.myTeamDetails.description,
        lookingForSkills: [...this.myTeamDetails.lookingForSkills]
      };
      this.skillInput = '';
      this.isEditModalOpen = true;
    }
  }

  saveTeamEdits() {
    if (this.myTeamDetails) {
      this.myTeamDetails.name = this.teamForm.name;
      this.myTeamDetails.track = this.teamForm.track;
      this.myTeamDetails.description = this.teamForm.description;
      this.myTeamDetails.lookingForSkills = [...this.teamForm.lookingForSkills];
    }
    this.isEditModalOpen = false;
  }

  openDeleteConfirm() {
    this.isEditModalOpen = false;
    this.isDeleteConfirmOpen = true;
  }

  confirmDeleteTeam() {
    this.hasTeam = false;
    this.isCaptain = false;
    this.myTeamDetails = null;
    this.activeTab = 'find-teams';
    this.isDeleteConfirmOpen = false;
  }
}
