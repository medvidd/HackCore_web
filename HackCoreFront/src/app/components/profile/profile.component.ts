import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

interface Hackathon {
  id: number;
  name: string;
  status: 'Upcoming' | 'In Progress' | 'Completed';
  role: 'Organizer' | 'Participant';
  date: string;
  participants: number;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent {


  user = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'q@s.w',
    initials: 'JD'
  };

  filter: 'All' | 'Organizer' | 'Participant' = 'All';

  mockHackathons: Hackathon[] = [
    { id: 1, name: 'AI Innovation Summit 2026', role: 'Organizer', status: 'Upcoming', date: 'June 15-17, 2026', participants: 120 },
    { id: 2, name: 'Web3 Builder Marathon', role: 'Participant', status: 'In Progress', date: 'May 20-22, 2026', participants: 85 },
    { id: 3, name: 'Climate Tech Challenge', role: 'Organizer', status: 'Completed', date: 'April 10-12, 2026', participants: 150 },
    { id: 4, name: 'Mobile Dev Sprint', role: 'Participant', status: 'Completed', date: 'March 5-7, 2026', participants: 95 },
    { id: 5, name: 'Data Science Bootcamp', role: 'Organizer', status: 'Upcoming', date: 'July 1-3, 2026', participants: 110 },
    { id: 6, name: 'GameDev Jam 2026', role: 'Participant', status: 'Upcoming', date: 'June 25-27, 2026', participants: 200 },
  ];

  constructor(private router: Router, private authService: AuthService) {}

  get filteredHackathons(): Hackathon[] {
    if (this.filter === 'All') return this.mockHackathons;
    return this.mockHackathons.filter(h => h.role === this.filter);
  }

  get organizerCount(): number {
    return this.mockHackathons.filter(h => h.role === 'Organizer').length;
  }

  get participantCount(): number {
    return this.mockHackathons.filter(h => h.role === 'Participant').length;
  }

  setFilter(newFilter: 'All' | 'Organizer' | 'Participant') {
    this.filter = newFilter;
  }

  logout() {
    this.authService.logout(); // Виклик сервісу видалить токен і перенаправить на login
  }
}
