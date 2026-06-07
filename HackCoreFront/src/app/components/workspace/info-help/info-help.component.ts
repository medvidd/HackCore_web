import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface ScheduleEvent {
  id: number;
  title: string;
  type: 'general' | 'meal' | 'workshop' | 'checkpoint' | 'deadline';
  startTime: string;
  endTime: string;
  description: string;
  location: string;
}

export interface Announcement {
  id: number;
  title: string;
  message: string;
  timestamp: string;
  isImportant: boolean;
}

@Component({
  selector: 'app-info-help',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './info-help.component.html',
  styleUrls: ['./info-help.component.scss']
})
export class InfoHelpComponent implements OnInit {
  hackathonId: string = '1';
  themeColor: string = '#00FF66'; // Основний зелений по стандарту

  activeTab: 'schedule' | 'announcements' | 'mentor' = 'schedule';

  // Поля форми для запиту ментора
  helpRequestTitle: string = '';
  helpRequestText: string = '';

  // Моковий стейт для запиту
  activeRequest: { title: string; message: string; timestamp: string; isResolved: boolean } | null = null;

  // --- MOCK DATA ---
  mockSchedule: ScheduleEvent[] = [
    { id: 1, title: 'Registration & Check-in', type: 'general', startTime: '2026-06-08T09:00:00', endTime: '2026-06-08T10:00:00', description: 'Welcome participants and distribute badges', location: 'Main Lobby' },
    { id: 2, title: 'Opening Ceremony', type: 'general', startTime: '2026-06-08T10:00:00', endTime: '2026-06-08T11:00:00', description: 'Introduction and keynote speech', location: 'Main Hall' },
    { id: 3, title: 'Hackathon Kickoff', type: 'general', startTime: '2026-06-08T11:00:00', endTime: '2026-06-08T11:30:00', description: 'Official start of the hackathon', location: 'All Rooms' },
    { id: 4, title: 'Lunch Break', type: 'meal', startTime: '2026-06-08T12:30:00', endTime: '2026-06-08T13:30:00', description: 'Catered lunch in cafeteria', location: 'Cafeteria' },
    { id: 5, title: 'Tech Workshop: AI/ML', type: 'workshop', startTime: '2026-06-08T14:00:00', endTime: '2026-06-08T15:30:00', description: 'Learn about AI/ML APIs and tools', location: 'Room A' },
    { id: 6, title: 'Mentor Office Hours', type: 'general', startTime: '2026-06-08T15:30:00', endTime: '2026-06-08T17:00:00', description: 'Get help from mentors', location: 'Mentor Zone' },
    { id: 7, title: 'Dinner Break', type: 'meal', startTime: '2026-06-08T18:00:00', endTime: '2026-06-08T19:00:00', description: 'Evening meal', location: 'Cafeteria' },
    { id: 8, title: 'Midnight Snacks', type: 'meal', startTime: '2026-06-09T00:00:00', endTime: '2026-06-09T00:30:00', description: 'Late night refreshments', location: 'Cafeteria' },
    { id: 9, title: 'Breakfast', type: 'meal', startTime: '2026-06-09T08:00:00', endTime: '2026-06-09T09:00:00', description: 'Morning meal', location: 'Cafeteria' },
    { id: 10, title: 'Progress Checkpoint', type: 'checkpoint', startTime: '2026-06-09T10:00:00', endTime: '2026-06-09T11:00:00', description: 'Quick progress update from teams', location: 'Main Hall' },
    { id: 11, title: 'Final Submission Deadline', type: 'deadline', startTime: '2026-06-09T12:00:00', endTime: '2026-06-09T12:00:00', description: 'Project submission cutoff', location: 'Online' },
    { id: 12, title: 'Demo & Pitches', type: 'general', startTime: '2026-06-09T13:00:00', endTime: '2026-06-09T15:00:00', description: '5-minute presentations from teams', location: 'Main Hall' },
    { id: 13, title: 'Judging', type: 'general', startTime: '2026-06-09T15:00:00', endTime: '2026-06-09T17:00:00', description: 'Judges evaluate all projects', location: 'Main Hall' },
    { id: 14, title: 'Closing Ceremony & Awards', type: 'general', startTime: '2026-06-09T17:00:00', endTime: '2026-06-09T18:00:00', description: 'Winners announcement and prizes', location: 'Main Hall' }
  ];

  mockAnnouncements: Announcement[] = [
    { id: 1, title: 'WiFi Password Updated', message: 'The WiFi password has been changed for security. New password: HackCore2026! Please reconnect your devices.', timestamp: '2026-06-08T10:15:00', isImportant: true },
    { id: 2, title: 'Workshop Starting Soon', message: 'AI/ML workshop starts in Room A at 2 PM. Don\'t miss this opportunity to learn from industry experts!', timestamp: '2026-06-08T13:45:00', isImportant: false },
    { id: 3, title: 'Mentor Office Hours', message: 'Mentors are available from 3:30 PM to 5:00 PM in the Mentor Zone. Feel free to drop by with your questions!', timestamp: '2026-06-08T13:30:00', isImportant: false },
    { id: 4, title: 'Submission Deadline Reminder', message: 'Final submissions are due tomorrow at 12:00 PM sharp. Make sure to test your demo link before submitting!', timestamp: '2026-06-08T09:30:00', isImportant: true }
  ];

  ngOnInit() {}

  get importantAnnouncementsCount(): number {
    return this.mockAnnouncements.filter(a => a.isImportant).length;
  }

  get groupedSchedule(): { date: string, events: ScheduleEvent[] }[] {
    const groups: { [key: string]: ScheduleEvent[] } = {};
    this.mockSchedule.forEach(event => {
      const dateKey = this.formatDate(event.startTime);
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(event);
    });

    return Object.keys(groups).map(key => ({
      date: key,
      events: groups[key]
    }));
  }

  formatTime(isoString: string): string {
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  formatDate(isoString: string): string {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  formatTimestamp(isoString: string): string {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return this.formatDate(isoString);
  }

  submitHelpRequest() {
    if (!this.helpRequestTitle.trim() || !this.helpRequestText.trim()) return;

    this.activeRequest = {
      title: this.helpRequestTitle,
      message: this.helpRequestText,
      timestamp: new Date().toISOString(),
      isResolved: false
    };

    this.helpRequestTitle = '';
    this.helpRequestText = '';
  }
}
