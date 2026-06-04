import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

// ==========================================
// Інтерфейси (відповідають DTO з бекенду)
// ==========================================

// --- Criteria Setup ---
export interface JudgingCriterionDto {
  id: string;
  trackId: string;
  name: string;
  maxPoints: number;
}

export interface CreateCriterionDto {
  trackId: string;
  name: string;
  maxPoints: number;
}

// --- Evaluation Sheet ---
export interface ScoreDto {
  criterionId: string;
  points: number;
}

export interface TeamEvaluationDto {
  teamId: string;
  judgeId: string;
  scores: ScoreDto[];
  feedback: string | null;
}

export interface SaveEvaluationDto {
  teamId: string;
  scores: ScoreDto[];
  feedback: string | null;
}

export interface JudgeInfoDto {
  judgeId: string;
  name: string;
  role: string;
}

// --- Leaderboard ---
export interface LeaderboardTeamDto {
  teamId: string;
  teamName: string;
  trackId: string;
  trackName: string;
  rawAverage: number;
  finalScore: number;
  evaluatedByJudgesCount: number;
}

// ==========================================
// Сервіс
// ==========================================

@Injectable({
  providedIn: 'root'
})
export class JudgingService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  constructor(private http: HttpClient) {}

  // ─── 1. CRITERIA SETUP (Admin) ───────────────────────────────────────

  getCriteria(hackathonId: string): Observable<JudgingCriterionDto[]> {
    return this.http.get<JudgingCriterionDto[]>(`${this.apiUrl}/${hackathonId}/judging/criteria`);
  }

  createCriterion(hackathonId: string, data: CreateCriterionDto): Observable<any> {
    return this.http.post(`${this.apiUrl}/${hackathonId}/judging/criteria`, data);
  }

  deleteCriterion(hackathonId: string, criterionId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/judging/criteria/${criterionId}`);
  }

  // ─── 2. EVALUATION SHEET (Judge) ─────────────────────────────────────

  getJudges(hackathonId: string): Observable<JudgeInfoDto[]> {
    return this.http.get<JudgeInfoDto[]>(`${this.apiUrl}/${hackathonId}/judging/judges`);
  }

  getTeamEvaluation(hackathonId: string, teamId: string, judgeId?: string | null): Observable<TeamEvaluationDto> {
    let params = new HttpParams();
    if (judgeId) {
      params = params.set('judgeId', judgeId);
    }
    return this.http.get<TeamEvaluationDto>(`${this.apiUrl}/${hackathonId}/judging/evaluations/${teamId}`, { params });
  }

  saveTeamEvaluation(hackathonId: string, data: SaveEvaluationDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/judging/evaluations`, data);
  }

  // ─── 3. LEADERBOARD ──────────────────────────────────────────────────

  getLeaderboard(hackathonId: string, trackId?: string | null): Observable<LeaderboardTeamDto[]> {
    let params = new HttpParams();
    if (trackId) {
      params = params.set('trackId', trackId);
    }
    return this.http.get<LeaderboardTeamDto[]>(`${this.apiUrl}/${hackathonId}/judging/leaderboard`, { params });
  }
}
