import { Component, OnInit, OnDestroy, computed, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

// Сервіси
import {  JudgingService, JudgingCriterionDto, JudgeInfoDto, LeaderboardTeamDto, ScoreDto } from '../../../services/judging.service';
import { TracksScheduleService, TrackDto } from '../../../services/tracks-schedule.service';
import { TeamManagementService, TeamSummaryDto } from '../../../services/team-management.service';
import { SignalrService } from '../../../services/signalr.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-judging',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './judging.component.html',
  styleUrls: ['./judging.component.scss']
})
export class JudgingComponent implements OnInit, OnDestroy {
  // Ін'єкції сервісів
  private route = inject(ActivatedRoute);
  private judgingService = inject(JudgingService);
  private tracksService = inject(TracksScheduleService);
  private teamService = inject(TeamManagementService);
  private signalR = inject(SignalrService);
  private authService = inject(AuthService);

  hackathonId: string = '';

  // TODO: Отримувати реальну роль користувача з HackathonService
  isAdmin = true;
  currentUserId: string = '';

  // Стан UI
  activeTab = signal<'evaluate' | 'leaderboard' | 'criteria'>('evaluate');
  selectedTrackId = signal<string | null>(null);
  selectedTeamId = signal<string | null>(null);
  viewJudgeId = signal<string | null>(null); // null = "Current Judge" (Я)

  isSystemInitialized = signal<boolean>(true); // Припустимо, що система завжди ініціалізована
  isModifierModalOpen = signal<boolean>(false);

  // Дані з бекенду (Signals)
  tracks = signal<TrackDto[]>([]);
  teams = signal<TeamSummaryDto[]>([]);
  criteria = signal<JudgingCriterionDto[]>([]);
  judges = signal<JudgeInfoDto[]>([]);
  leaderboardData = signal<LeaderboardTeamDto[]>([]);

  // Локальний стан для оцінювання поточної команди
  currentEvaluationScores = signal<ScoreDto[]>([]);
  currentFeedback = signal<string>('');

  // Форми
  newCriterion = { name: '', maxScore: 10 };
  newModifier = { teamId: '', type: 'penalty' as 'bonus' | 'penalty', amount: 0, reason: '' };

  private subs: Subscription = new Subscription();

  // ─── ОБЧИСЛЮВАЛЬНІ ВЛАСТИВОСТІ (COMPUTED) ──────────────────────────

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
    this.hackathonId = this.route.snapshot.paramMap.get('id') || '';

    // Отримуємо ID поточного користувача
    this.authService.getMyProfile().subscribe(profile => {
      this.currentUserId = profile.id;
    });

    this.loadInitialData();

    // Підписки SignalR для ріал-тайм оновлень
    this.subs.add(
      this.signalR.criteriaUpdated$.subscribe(() => this.loadCriteria())
    );
    this.subs.add(
      this.signalR.leaderboardUpdated$.subscribe(() => {
        if (this.activeTab() === 'leaderboard') this.loadLeaderboard();
      })
    );
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  // ─── ЗАВАНТАЖЕННЯ ДАНИХ ───────────────────────────────────────────

  loadInitialData() {
    // Завантажуємо треки
    this.tracksService.getTracks(this.hackathonId).subscribe(res => {
      this.tracks.set(res);
      if (res.length > 0) this.selectedTrackId.set(res[0].id);
    });

    // Завантажуємо команди (фільтруємо тільки ті, що не rejected/pending, наприклад)
    this.teamService.getPeopleAndTeams(this.hackathonId).subscribe(res => {
      this.teams.set(res.teams);
      if (res.teams.length > 0) this.newModifier.teamId = res.teams[0].id;
    });

    this.loadCriteria();
    this.loadJudges();
  }

  loadCriteria() {
    this.judgingService.getCriteria(this.hackathonId).subscribe(res => {
      this.criteria.set(res);
    });
  }

  loadJudges() {
    if (this.isAdmin) {
      this.judgingService.getJudges(this.hackathonId).subscribe(res => {
        this.judges.set(res);
      });
    }
  }

  loadLeaderboard() {
    // Якщо вибрано трек - фільтруємо, інакше вантажимо загальний
    this.judgingService.getLeaderboard(this.hackathonId, this.selectedTrackId()).subscribe(res => {
      this.leaderboardData.set(res);
    });
  }

  // Перемикання табів
  switchTab(tab: 'evaluate' | 'leaderboard' | 'criteria') {
    this.activeTab.set(tab);
    if (tab === 'leaderboard') {
      this.loadLeaderboard();
    }
  }

  // При виборі треку скидаємо команду і оновлюємо лідерборд (якщо ми на тій вкладці)
  onTrackChange(trackId: string) {
    this.selectedTrackId.set(trackId);
    this.selectedTeamId.set(null);
    if (this.activeTab() === 'leaderboard') {
      this.loadLeaderboard();
    }
  }

  // ─── ЛОГІКА ОЦІНЮВАННЯ ────────────────────────────────────────────

  selectTeam(teamId: string) {
    this.selectedTeamId.set(teamId);
    const judgeToView = this.viewJudgeId(); // null = я, інакше = ID іншого судді

    this.judgingService.getTeamEvaluation(this.hackathonId, teamId, judgeToView).subscribe(res => {
      this.currentEvaluationScores.set(res.scores || []);
      this.currentFeedback.set(res.feedback || '');
    });
  }

  onJudgeViewChange(judgeId: string | null) {
    this.viewJudgeId.set(judgeId);
    // Якщо команда вже вибрана, перезавантажуємо її оцінки для нового судді
    if (this.selectedTeamId()) {
      this.selectTeam(this.selectedTeamId()!);
    }
  }

  getScoreValue(criterionId: string): number {
    const scoreObj = this.currentEvaluationScores().find(s => s.criterionId === criterionId);
    return scoreObj ? scoreObj.points : 0;
  }

  updateScoreValue(criterionId: string, value: string | number) {
    // Блокуємо зміну, якщо ми переглядаємо чужу таблицю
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
        console.log('Evaluation saved');
        this.selectedTeamId.set(null); // Закриваємо форму після збереження
      },
      error: (err) => console.error('Failed to save evaluation', err)
    });
  }

  // ─── ЛОГІКА КРИТЕРІЇВ ─────────────────────────────────────────────

  addCriterion() {
    if (!this.newCriterion.name || !this.selectedTrackId()) return;

    const payload = {
      trackId: this.selectedTrackId()!,
      name: this.newCriterion.name,
      maxPoints: this.newCriterion.maxScore
    };

    this.judgingService.createCriterion(this.hackathonId, payload).subscribe(() => {
      this.newCriterion.name = '';
      this.newCriterion.maxScore = 10;
      this.loadCriteria(); // Оновлюємо список
    });
  }

  deleteCriterion(id: string) {
    this.judgingService.deleteCriterion(this.hackathonId, id).subscribe(() => {
      this.loadCriteria();
    });
  }

  // ─── ЛОГІКА МОДИФІКАТОРІВ (Бонуси/Штрафи) ──────────────────────────

  applyModifier() {
    // В поточній реалізації БД ми відмовилися від ScoreModifiers.
    // Але якщо ви повернете цю логіку на бекенді, тут буде HTTP POST запит.
    console.log('Apply modifier logic called', this.newModifier);
    this.isModifierModalOpen.set(false);
  }
}
