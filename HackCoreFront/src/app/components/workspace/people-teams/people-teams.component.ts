import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarInitial: string;
  skills: string[];
  status: 'present' | 'absent';
}

export interface Team {
  id: string;
  name: string;
  track: string;
  status: 'approved' | 'pending' | 'rejected';
  recruitmentStatus: 'Looking for members' | 'Team Full';
  membersCount: number;
  maxMembers: number;
  checkedIn: string;
  qualificationLink: string;
  members: TeamMember[];
}

export interface LoneWolf {
  id: string;
  name: string;
  email: string;
  description: string;
  avatarInitial: string;
  skills: string[];
  showContact?: boolean; // Для UI-логіки розгортання контактів
}

@Component({
  selector: 'app-people-teams',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './people-teams.component.html',
  styleUrls: ['./people-teams.component.scss']
})
export class PeopleTeamsComponent {
  activeTab: 'teams' | 'loneWolves' = 'teams';
  searchQuery: string = '';
  statusFilter: 'all' | 'approved' | 'pending' | 'rejected' = 'all';

  expandedTeams: Set<string> = new Set(['1']);
  activeReviewTeams: Set<string> = new Set();

  teams: Team[] = [
    {
      id: '1',
      name: 'AI Innovators',
      track: 'Artificial Intelligence',
      status: 'approved',
      recruitmentStatus: 'Team Full',
      membersCount: 3,
      maxMembers: 3,
      checkedIn: '2/3',
      qualificationLink: 'https://github.com/team/project',
      members: [
        { id: 'm1', name: 'Alice Johnson', email: 'alice@email.com', role: 'Team Lead', avatarInitial: 'A', skills: ['Python', 'TensorFlow', 'ML'], status: 'present' },
        { id: 'm2', name: 'Bob Smith', email: 'bob@email.com', role: 'Developer', avatarInitial: 'B', skills: ['PyTorch', 'NLP'], status: 'present' },
        { id: 'm3', name: 'Carol White', email: 'carol@email.com', role: 'Designer', avatarInitial: 'C', skills: ['Figma', 'UI/UX'], status: 'absent' }
      ]
    },
    {
      id: '2',
      name: 'Blockchain Squad',
      track: 'Web3',
      status: 'pending',
      recruitmentStatus: 'Looking for members',
      membersCount: 2,
      maxMembers: 4,
      checkedIn: '0/2',
      qualificationLink: 'https://github.com/team/dapp',
      members: [
        { id: 'm4', name: 'David Chen', email: 'david@email.com', role: 'Team Lead', avatarInitial: 'D', skills: ['Solidity', 'Web3.js'], status: 'absent' },
        { id: 'm5', name: 'Eve Martinez', email: 'eve@email.com', role: 'Developer', avatarInitial: 'E', skills: ['React', 'Ethers.js'], status: 'absent' }
      ]
    },
    {
      id: '3',
      name: 'Climate Coders',
      track: 'Climate Tech',
      status: 'rejected',
      recruitmentStatus: 'Team Full',
      membersCount: 4,
      maxMembers: 4,
      checkedIn: '0/4',
      qualificationLink: '',
      members: [
        { id: 'm6', name: 'Frank Lee', email: 'frank@email.com', role: 'Team Lead', avatarInitial: 'F', skills: ['IoT', 'Arduino'], status: 'absent' }
      ]
    }
  ];

  loneWolves: LoneWolf[] = [
    {
      id: 'w1',
      name: 'Jack Brown',
      email: 'jack.brown@email.com',
      description: 'Backend developer with 5 years experience',
      avatarInitial: 'J',
      skills: ['.NET', 'C#', 'Azure']
    },
    {
      id: 'w2',
      name: 'Kate Wilson',
      email: 'kate.w@email.com',
      description: 'Frontend specialist, love building UIs',
      avatarInitial: 'K',
      skills: ['Angular', 'TypeScript', 'RxJS']
    },
    {
      id: 'w3',
      name: 'Leo Davis',
      email: 'leo.davis@email.com',
      description: 'Product designer looking for a dev team',
      avatarInitial: 'L',
      skills: ['UI/UX', 'Figma', 'Illustration']
    },
    {
      id: 'w4',
      name: 'Maya Thompson',
      email: 'maya.t@email.com',
      description: 'Full-stack developer, prefer backend',
      avatarInitial: 'M',
      skills: ['Python', 'FastAPI', 'PostgreSQL']
    }
  ];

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

  getFilteredTeams(): Team[] {
    let filtered = this.teams;
    if (this.statusFilter !== 'all') {
      filtered = filtered.filter(t => t.status === this.statusFilter);
    }
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(team =>
        team.name.toLowerCase().includes(query) ||
        team.track.toLowerCase().includes(query) ||
        team.members.some(member => member.name.toLowerCase().includes(query))
      );
    }
    return filtered;
  }

  getFilteredLoneWolves(): LoneWolf[] {
    if (!this.searchQuery) return this.loneWolves;
    const query = this.searchQuery.toLowerCase();
    return this.loneWolves.filter(wolf =>
      wolf.name.toLowerCase().includes(query) ||
      wolf.skills.some(skill => skill.toLowerCase().includes(query))
    );
  }

  // --- Дії з Командами ---
  changeTeamStatus(team: Team, newStatus: 'approved' | 'pending' | 'rejected', event: Event) {
    event.stopPropagation();
    team.status = newStatus;
    // Після зміни статусу закриваємо кнопки
    this.activeReviewTeams.delete(team.id);
  }

  notifyTeam(team: Team) {
    alert(`Notify modal opened for ${team.name}`);
  }

  toggleCheckIn(member: TeamMember) {
    member.status = member.status === 'present' ? 'absent' : 'present';
  }

  // --- Дії з Одинаками ---
  toggleContact(wolf: LoneWolf) {
    wolf.showContact = !wolf.showContact;
  }

  copyToClipboard(email: string, event: Event) {
    event.stopPropagation();
    navigator.clipboard.writeText(email).then(() => {
      alert(`Email ${email} copied to clipboard!`); // Можна замінити на красивий Toast
    });
  }

  toggleReviewMode(teamId: string, event: Event) {
    event.stopPropagation();
    if (this.activeReviewTeams.has(teamId)) {
      this.activeReviewTeams.delete(teamId);
    } else {
      this.activeReviewTeams.add(teamId);
    }
  }
}
