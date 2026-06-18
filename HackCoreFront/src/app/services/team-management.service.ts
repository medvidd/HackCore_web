import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';


export interface TeamMemberDto {
  memberId: string;
  name: string;
  email: string;
  roleInTeam: string | null;
  avatarInitial: string;
  skills: string[];
  isPresent: boolean;
  phoneNumber?: string;
}

export interface TeamSummaryDto {
  id: string;
  name: string;
  trackName: string;
  status: 'pending' | 'approved' | 'rejected';
  isLookingForMembers: boolean;
  membersCount: number;
  maxMembers: number;
  checkedInCount: number;
  qualificationLink: string | null;
  members: TeamMemberDto[];
}

export interface LoneWolfDto {
  memberId: string;
  name: string;
  email: string;
  description: string | null;
  avatarInitial: string;
  skills: string[];
  showContact?: boolean;
  isCopied?: boolean;
  phoneNumber?: string;
}

export interface PeopleAndTeamsResponse {
  teams: TeamSummaryDto[];
  loneWolves: LoneWolfDto[];
}


@Injectable({
  providedIn: 'root'
})
export class TeamManagementService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  constructor(private http: HttpClient) {}

  getPeopleAndTeams(hackathonId: string): Observable<PeopleAndTeamsResponse> {
    return this.http.get<PeopleAndTeamsResponse>(`${this.apiUrl}/${hackathonId}/team-management`);
  }

  updateTeamStatus(hackathonId: string, teamId: string, status: 'pending' | 'approved' | 'rejected'): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${hackathonId}/team-management/teams/${teamId}/status`, { status });
  }

  toggleCheckIn(hackathonId: string, memberId: string, isPresent: boolean): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${hackathonId}/team-management/members/${memberId}/checkin`, { isPresent });
  }
}
