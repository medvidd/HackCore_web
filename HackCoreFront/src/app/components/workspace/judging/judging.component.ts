import { Component, OnInit, OnDestroy, computed, signal, inject, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { JudgingService, JudgingCriterionDto, JudgeInfoDto, LeaderboardTeamDto, ScoreDto } from '../../../services/judging.service';
import { TracksScheduleService, TrackDto } from '../../../services/tracks-schedule.service';
import { TeamManagementService, TeamSummaryDto } from '../../../services/team-management.service';
import { SignalrService } from '../../../services/signalr.service';
import { AuthService } from '../../../services/auth.service';
import { HackathonService } from '../../../services/hackathon.service';

@Component({
  selector: 'app-judging',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './judging.component.html',
  styleUrls: ['./judging.component.scss']
})
export class JudgingComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private judgingService = inject(JudgingService);
  private tracksService = inject(TracksScheduleService);
  private teamService = inject(TeamManagementService);
  private signalR = inject(SignalrService);
  private authService = inject(AuthService);
  private hackathonService = inject(HackathonService);
  private zone = inject(NgZone); // ДОДАНО для SignalR

  hackathonId: string = '';

  isAdmin = false;
  isManager = false;
  currentUserId: string = '';

  activeTab = signal<'evaluate' | 'leaderboard' | 'criteria' | 'my-scores'>('evaluate');
  myTeamId = signal<string | null>(null);
  participantJudges = signal<JudgeInfoDto[]>([]);

  selectedTrackId = signal<string | null>(null);
  selectedTeamId = signal<string | null>(null);
  viewJudgeId = signal<string | null>(null);

  isSystemInitialized = signal<boolean>(false);

  tracks = signal<TrackDto[]>([]);
  teams = signal<TeamSummaryDto[]>([]);
  criteria = signal<JudgingCriterionDto[]>([]);
  activeOtherJudges = signal<JudgeInfoDto[]>([]);
  leaderboardData = signal<LeaderboardTeamDto[]>([]);

  currentEvaluationScores = signal<ScoreDto[]>([]);
  currentFeedback = signal<string>('');

  themeColor: string = '#00FF66';

  newCriterion = { name: '', maxScore: 10 };

  private subs: Subscription = new Subscription();

  teamsInSelectedTrack = computed(() =>
    this.teams().filter(t => t.trackName === this.tracks().find(tr => tr.id === this.selectedTrackId())?.name)
  );

  activeCriteria = computed(() =>
    this.criteria().filter(c => c.trackId === this.selectedTrackId())
  );

  selectedTrackName = computed(() =>
    this.tracks().find(t => t.id === this.selectedTrackId())?.name || ''
  );

  selectedTeamName = computed(() =>
    this.teams().find(t => t.id === this.selectedTeamId())?.name || ''
  );

  ngOnInit() {
    this.hackathonId = this.route.snapshot.paramMap.get('id') ||
      this.route.parent?.snapshot.paramMap.get('id') || '';

    if (!this.hackathonId) return;

    this.authService.getMyProfile().subscribe({
      next: (profile: any) => this.currentUserId = profile.id
    });

    this.loadInitialData();

    // Загортаємо підписки SignalR в NgZone для миттєвого оновлення Angular Signals
    this.subs.add(
      this.signalR.criteriaUpdated$.subscribe(() => {
        this.zone.run(() => this.loadCriteria());
      })
    );
    this.subs.add(
      this.signalR.leaderboardUpdated$.subscribe(() => {
        this.zone.run(() => {
          if (this.activeTab() === 'leaderboard') this.loadLeaderboard();
          // Оновлюємо також поточні перегляди балів, якщо ми переглядаємо когось
          if (this.viewJudgeId() !== null && this.selectedTeamId()) {
            this.selectTeam(this.selectedTeamId()!);
          }
        });
      })
    );
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  loadInitialData() {
    (this.hackathonService as any).getHackathonDetails(this.hackathonId).subscribe({
      next: (hackathon: any) => {
        this.isAdmin = hackathon.userRole === 'Admin';
        this.isManager = hackathon.userRole === 'Manager';
        this.themeColor = hackathon.themeColorHex || '#00FF66';

        // Тепер завантажуємо суддів для ВСІХ ролей
        this.loadJudges();

        if (!this.isAdmin && !this.isManager) {
          this.switchTab('leaderboard'); // Залишаємо дефолтом
        }
      }
    });

    this.tracksService.getTracks(this.hackathonId).subscribe({
      next: (res: any) => {
        this.tracks.set(res);
        this.selectedTrackId.set(null);
      }
    });

    this.teamService.getPeopleAndTeams(this.hackathonId).subscribe({
      next: (res: any) => {
        this.teams.set(res.teams);

        // Логіка пошуку власної команди для учасника
        if (!this.isAdmin && !this.isManager) {
          // УВАГА: Замініть 'members' на вашу реальну назву масиву учасників у TeamSummaryDto
          const myTeam = res.teams.find((t: any) =>
            t.members?.some((m: any) => m.id === this.currentUserId)
          );

          if (myTeam) {
            this.myTeamId.set(myTeam.id);
            // Встановлюємо трек, щоб відмалювалися правильні критерії
            const track = this.tracks().find(tr => tr.name === myTeam.trackName);
            if (track) this.selectedTrackId.set(track.id);
          }
        }
      }
    });

    this.loadCriteria();
  }

  loadJudges() {
    this.judgingService.getJudges(this.hackathonId).subscribe({
      next: (res: any) => {
        if (this.isAdmin || this.isManager) {
          const amIActive = res.some((j: any) => j.judgeId === this.currentUserId);
          if (amIActive) {
            this.isSystemInitialized.set(true);
          }
          const others = res.filter((j: any) => j.judgeId !== this.currentUserId);
          this.activeOtherJudges.set(others);
        } else {
          // Зберігаємо всіх суддів для учасників
          this.participantJudges.set(res);
        }
      }
    });
  }

// Новий метод для вкладки учасника
  onParticipantJudgeChange(judgeId: string | null) {
    this.viewJudgeId.set(judgeId);
    if (judgeId && this.myTeamId()) {
      // Перевикористовуємо існуючий метод завантаження балів
      this.selectTeam(this.myTeamId()!);
    } else {
      this.currentEvaluationScores.set([]);
      this.currentFeedback.set('');
    }
  }

  loadCriteria() {
    this.judgingService.getCriteria(this.hackathonId).subscribe({
      next: (res: any) => this.criteria.set(res)
    });
  }

  loadLeaderboard() {
    this.judgingService.getLeaderboard(this.hackathonId, this.selectedTrackId()).subscribe({
      next: (res: any) => this.leaderboardData.set(res)
    });
  }

  switchTab(tab: 'evaluate' | 'leaderboard' | 'criteria' | 'my-scores') {
    this.activeTab.set(tab);
    if (tab === 'leaderboard') {
      this.loadLeaderboard();
    }
  }

  onTrackChange(trackId: string | null) {
    this.selectedTrackId.set(trackId);
    this.selectedTeamId.set(null);

    if (this.activeTab() === 'leaderboard') {
      this.loadLeaderboard();
    }
  }

  selectTeam(teamId: string) {
    this.selectedTeamId.set(teamId);
    const judgeToView = this.viewJudgeId();

    this.judgingService.getTeamEvaluation(this.hackathonId, teamId, judgeToView).subscribe({
      next: (res: any) => {
        this.currentEvaluationScores.set(res.scores || []);
        this.currentFeedback.set(res.feedback || '');
      }
    });
  }

  onJudgeViewChange(judgeId: string | null) {
    const actualJudgeId = judgeId === 'null' ? null : judgeId;
    this.viewJudgeId.set(actualJudgeId);

    if (this.selectedTeamId()) {
      this.selectTeam(this.selectedTeamId()!);
    }
  }

  getScoreValue(criterionId: string): number {
    const scoreObj = this.currentEvaluationScores().find(s => s.criterionId === criterionId);
    return scoreObj ? scoreObj.points : 0;
  }

  updateScoreValue(criterionId: string, value: string | number) {
    if (this.viewJudgeId() !== null) return;

    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return;

    this.currentEvaluationScores.update(scores => {
      const existing = scores.find(s => s.criterionId === criterionId);
      if (existing) {
        return scores.map(s => s.criterionId === criterionId ? { ...s, points: numValue } : s);
      } else {
        return [...scores, { criterionId, points: numValue }];
      }
    });
  }

  updateFeedback(value: string) {
    if (this.viewJudgeId() !== null) return;
    this.currentFeedback.set(value);
  }

  saveEvaluation() {
    const teamId = this.selectedTeamId();
    if (!teamId || this.viewJudgeId() !== null) return;

    const payload = {
      teamId: teamId,
      scores: this.currentEvaluationScores(),
      feedback: this.currentFeedback()
    };

    this.judgingService.saveTeamEvaluation(this.hackathonId, payload).subscribe({
      next: () => {
        // Якщо система не була ініціалізована, після збереження першого балу - ініціалізуємо
        if (!this.isSystemInitialized()) {
          this.isSystemInitialized.set(true);
        }
      }
    });
  }

  addCriterion() {
    if (!this.newCriterion.name || !this.selectedTrackId()) return;

    const payload = {
      trackId: this.selectedTrackId()!,
      name: this.newCriterion.name,
      maxPoints: this.newCriterion.maxScore
    };

    this.judgingService.createCriterion(this.hackathonId, payload).subscribe({
      next: () => {
        this.newCriterion.name = '';
        this.newCriterion.maxScore = 10;
        this.loadCriteria();
      }
    });
  }

  deleteCriterion(id: string) {
    this.judgingService.deleteCriterion(this.hackathonId, id).subscribe({
      next: () => this.loadCriteria()
    });
  }
}
