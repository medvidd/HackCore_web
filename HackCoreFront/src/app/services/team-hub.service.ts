import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';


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
  status: string;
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
  teamId: string;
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

@Injectable({
  providedIn: 'root'
})
export class TeamHubService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  constructor(private http: HttpClient) {}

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

  sendJoinRequest(hackathonId: string, payload: CreateJoinRequestPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/send`, payload);
  }

  inviteHacker(hackathonId: string, payload: CreateJoinRequestPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/invite`, payload);
  }

  captainApproveRequest(hackathonId: string, requestId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/captain-approve`, {});
  }

  hackerAcceptInvitation(hackathonId: string, requestId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/hacker-accept`, {});
  }

  captainRejectRequest(hackathonId: string, requestId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/captain-reject`, {});
  }

  cancelOrDeclineRequest(hackathonId: string, requestId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/team-hub/requests/${requestId}/cancel`);
  }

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
