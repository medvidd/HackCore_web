import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Team {
  id: number;
  name: string;
}

interface HelpRequest {
  id: number;
  teamName: string;
  message: string;
  createdAt: string;
  resolved: boolean;
  priority: 'high' | 'medium' | 'low';
}

interface Announcement {
  id: number;
  tag: string;
  message: string;
  sentAt: string;
  sentBy: string;
  targetTeam: string | null;
}

@Component({
  selector: 'app-help-desk',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './help-desk.component.html',
  styleUrls: ['./help-desk.component.scss']
})
export class HelpDeskComponent implements OnInit {
  hackathonId: number = 1;

  activeTab: 'requests' | 'announcements' = 'requests';
  requestFilter: 'active' | 'resolved' = 'active';

  mockTeams: Team[] = [
    { id: 1, name: "AI Innovators" },
    { id: 2, name: "Blockchain Squad" },
    { id: 3, name: "Climate Coders" },
    { id: 4, name: "Code Warriors" },
    { id: 5, name: "Data Wizards" },
    { id: 6, name: "Web Masters" },
  ];

  requests: HelpRequest[] = [
    { id: 1, teamName: "AI Innovators", message: "WiFi not working in Hall B, cannot access cloud resources", createdAt: "2026-06-15T14:30:00", resolved: false, priority: "high" },
    { id: 2, teamName: "Blockchain Squad", message: "Need clarification on API authentication requirements", createdAt: "2026-06-15T15:15:00", resolved: false, priority: "medium" },
    { id: 3, teamName: "Climate Coders", message: "Laptop power adapter broken, need replacement", createdAt: "2026-06-15T15:45:00", resolved: false, priority: "high" },
    { id: 4, teamName: "Code Warriors", message: "Question about submission deadline extension", createdAt: "2026-06-15T16:00:00", resolved: false, priority: "low" },
    { id: 5, teamName: "Data Wizards", message: "Database connection issue resolved, thank you!", createdAt: "2026-06-15T13:00:00", resolved: true, priority: "medium" },
    { id: 6, teamName: "Web Masters", message: "Monitor not working, got replacement", createdAt: "2026-06-15T12:30:00", resolved: true, priority: "low" },
  ];

  announcements: Announcement[] = [
    { id: 1, tag: "Lunch Break", message: "Lunch break starts in 15 minutes. Please head to the cafeteria on the 2nd floor.", sentAt: "2026-06-15T12:45:00", sentBy: "Sarah Johnson", targetTeam: null },
    { id: 2, tag: "WiFi Update", message: "WiFi password has been changed. New password: HackCore2026!", sentAt: "2026-06-15T10:30:00", sentBy: "Mike Chen", targetTeam: null },
    { id: 3, tag: "Checkpoint", message: "Reminder: First checkpoint presentation at 4 PM. Prepare a 5-minute demo.", sentAt: "2026-06-15T09:00:00", sentBy: "Sarah Johnson", targetTeam: null },
    { id: 4, tag: "Response", message: "Your Docker issue - try restarting the daemon with sudo systemctl restart docker", sentAt: "2026-06-15T14:35:00", sentBy: "Mike Chen", targetTeam: "AI Innovators" },
  ];

  announcementTag = "";
  announcementText = "";
  targetTeam: string | null = null;

  replyModalOpen = false;
  replyingToRequest: any = null;
  replyText = "";

  ngOnInit() {}

  get filteredRequests() {
    return this.requestFilter === "active"
      ? this.requests.filter((r) => !r.resolved)
      : this.requests.filter((r) => r.resolved);
  }

  get openRequestsCount() {
    return this.requests.filter((r) => !r.resolved).length;
  }

  handleResolveRequest(requestId: number) {
    this.requests = this.requests.map((req) =>
      req.id === requestId ? { ...req, resolved: true } : req
    );
  }

  handleReopenRequest(requestId: number) {
    this.requests = this.requests.map((req) =>
      req.id === requestId ? { ...req, resolved: false } : req
    );
  }

  handleSendAnnouncement() {
    if (!this.announcementText.trim()) return;

    const newAnnouncement: Announcement = {
      id: this.announcements.length + 1,
      tag: this.announcementTag || "Announcement",
      message: this.announcementText,
      targetTeam: this.targetTeam,
      sentAt: new Date().toISOString(),
      sentBy: "Current User",
    };

    this.announcements = [newAnnouncement, ...this.announcements];
    this.announcementText = "";
    this.announcementTag = "";
    this.targetTeam = null;
  }

  handleOpenReply(request: any) {
    this.replyingToRequest = request;
    this.replyText = "";
    this.replyModalOpen = true;
  }

  handleSendReply() {
    if (!this.replyText.trim() || !this.replyingToRequest) return;

    const newAnnouncement: Announcement = {
      id: this.announcements.length + 1,
      tag: "Response",
      message: this.replyText,
      targetTeam: this.replyingToRequest.teamName,
      sentAt: new Date().toISOString(),
      sentBy: "Current User",
    };

    this.announcements = [newAnnouncement, ...this.announcements];
    this.replyText = "";
    this.replyModalOpen = false;
    this.replyingToRequest = null;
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
