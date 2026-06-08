import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// ==========================================
// Інтерфейси (відповідають DTO з бекенду)
// ==========================================

export interface TeamHubCard {
  id: string;
  name: string;
  trackName: string;
  memberCount: number;
  maxMembers: number;
  description: string | null;
  lookingForSkills: string[];
}

export interface HackerProfileCard {
  memberId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string | null;
  birthday?: string | null;
  skills: string[];
  description: string;
}

export interface SentRequest {
  id: string;
  teamId: string;
  teamName: string;
  status: string; // 'pending', 'approved_by_captain', 'rejected', 'canceled'
  message?: string | null;
  createdAt: string;
}

export interface TeamInvitation {
  id: string;
  teamId: string;
  teamName: string;
  teamCaptain: string;
  message?: string | null;
  createdAt: string;
}

export interface MyMatchmakingRequests {
  invitations: TeamInvitation[];
  sent: SentRequest[];
}

export interface IncomingJoinRequest {
  id: string;
  memberId: string;
  userName: string;
  userEmail: string;
  userPhoneNumber?: string | null;
  userBirthday?: string | null;
  userSkills: string[];
  userDescription: string;
  message?: string | null;
  createdAt: string;
}

export interface CreateJoinRequestPayload {
  teamId: string; // Також використовується як memberId у випадку inviteHacker
  message?: string | null;
}

export interface CreateHubTeamPayload {
  name: string;
  trackId: string;
  description: string;
  lookingForSkills: string[];
}

export interface UpdateHubTeamPayload {
  name: string;
  trackId: string;
  description: string;
  lookingForSkills: string[];
}

// ==========================================
// Сервіс
// ==========================================

@Injectable({
  providedIn: 'root'
})
export class TeamHubService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  constructor(private http: HttpClient) {}

  // ─── 1. Отримання списків (GET) ────────────────────────────────────────

  getOpenTeams(hackathonId: string): Observable<TeamHubCard[]> {
    return this.http.get<TeamHubCard[]>(`${this.apiUrl}/${hackathonId}/team-hub/teams`);
  }

  getLoneWolves(hackathonId: string): Observable<HackerProfileCard[]> {
    return this.http.get<HackerProfileCard[]>(`${this.apiUrl}/${hackathonId}/team-hub/hackers`);
  }

  getMyRequests(hackathonId: string): Observable<MyMatchmakingRequests> {
    return this.http.get<MyMatchmakingRequests>(`${this.apiUrl}/${hackathonId}/team-hub/my-requests`);
  }

  getIncomingRequests(hackathonId: string): Observable<IncomingJoinRequest[]> {
    return this.http.get<IncomingJoinRequest[]>(`${this.apiUrl}/${hackathonId}/team-hub/incoming-requests`);
  }

  // ─── 2. Дії із Запитами / Запрошеннями (Matchmaking) ─────────────────

  // Одинак проситься в команду
  sendJoinRequest(hackathonId: string, payload: CreateJoinRequestPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/send`, payload);
  }

  // Капітан запрошує одинака (у payload.teamId передається ID одинака)
  inviteHacker(hackathonId: string, payload: CreateJoinRequestPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/invite`, payload);
  }

  // Капітан схвалює запит (він стає запрошенням для юзера)
  captainApproveRequest(hackathonId: string, requestId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/captain-approve`, {});
  }

  // Одинак приймає запрошення і вступає в команду
  hackerAcceptInvitation(hackathonId: string, requestId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/hacker-accept`, {});
  }

  // Капітан відхиляє запит
  captainRejectRequest(hackathonId: string, requestId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/captain-reject`, {});
  }

  // Скасування надісланого запиту або відхилення вхідного запрошення (Lone Wolf)
  cancelOrDeclineRequest(hackathonId: string, requestId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/cancel`);
  }

  // ─── 3. Управління командою ────────────────────────────────────────────

  createTeam(hackathonId: string, payload: CreateHubTeamPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/teams`, payload);
  }

  updateTeamSettings(hackathonId: string, payload: UpdateHubTeamPayload): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/team-hub/teams`, payload);
  }

  toggleRecruiting(hackathonId: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${hackathonId}/team-hub/teams/toggle-recruiting`, {});
  }

  kickMember(hackathonId: string, memberId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/team-hub/members/${memberId}`);
  }

  leaveTeam(hackathonId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/leave`, {});
  }

  getMyTeamDetails(hackathonId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${hackathonId}/team-hub/my-team`);
  }
}
