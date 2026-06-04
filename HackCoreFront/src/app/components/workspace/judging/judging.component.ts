import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Track { id: string; name: string; }
interface Team { id: number; name: string; trackId: string; }
interface Criterion { id: number; trackId: string; name: string; maxScore: number; }
interface Modifier { id: number; teamId: number; type: 'bonus' | 'penalty'; amount: number; reason: string; }

@Component({
  selector: 'app-judging',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './judging.component.html',
  styleUrls: ['./judging.component.scss']
})
export class JudgingComponent {
  isAdmin = true;
  currentJudgeId = 'judge-1';

  activeTab = signal<'evaluate' | 'leaderboard' | 'criteria'>('evaluate');
  selectedTrack = signal<string>('track-ai');
  selectedTeamId = signal<number | null>(null);
  isSystemInitialized = signal<boolean>(false);
  isModifierModalOpen = signal<boolean>(false);

  tracks: Track[] = [
    { id: 'track-ai', name: 'AI & Machine Learning' },
    { id: 'track-web3', name: 'Web3 & Blockchain' },
    { id: 'track-climate', name: 'Climate & Sustainability' }
  ];

  teams: Team[] = [
    { id: 1, name: 'AI Innovators', trackId: 'track-ai' },
    { id: 2, name: 'DeepFake Detectors', trackId: 'track-ai' },
    { id: 3, name: 'Blockchain Squad', trackId: 'track-web3' },
    { id: 4, name: 'Climate Coders', trackId: 'track-climate' }
  ];

  criteria = signal<Criterion[]>([
    { id: 1, trackId: 'track-ai', name: 'Algorithmic Complexity', maxScore: 10 },
    { id: 2, trackId: 'track-ai', name: 'Model Training Quality', maxScore: 10 },
    { id: 3, trackId: 'track-ai', name: 'UI/UX & Presentation', maxScore: 5 }
  ]);

  // Зберігання балів: { judgeId: { teamId: { criterionId: score } } }
  globalScores = signal<Record<string, Record<number, Record<number, number>>>>({
    'judge-1': { 2: { 1: 10, 2: 9, 3: 2 } }
  });

  modifiers = signal<Modifier[]>([
    { id: 1, teamId: 1, type: 'penalty', amount: 1.5, reason: 'Exceeded presentation time' }
  ]);

  newCriterion = { name: '', maxScore: 10 };
  newModifier = { teamId: 1, type: 'penalty' as 'bonus' | 'penalty', amount: 0, reason: '' };

  teamsInSelectedTrack = computed(() =>
    this.teams.filter(t => t.trackId === this.selectedTrack())
  );

  activeCriteria = computed(() =>
    this.criteria().filter(c => c.trackId === this.selectedTrack())
  );

  leaderboardData = computed(() => {
    return this.teams.map(team => {
      const teamCriteria = this.criteria().filter(c => c.trackId === team.trackId);
      let totalSum = 0;

      teamCriteria.forEach(criterion => {
        let critSum = 0;
        let judgesCount = 0;
        Object.keys(this.globalScores()).forEach(judgeId => {
          const score = this.globalScores()[judgeId]?.[team.id]?.[criterion.id];
          if (score !== undefined) {
            critSum += score;
            judgesCount++;
          }
        });
        totalSum += judgesCount > 0 ? critSum / judgesCount : 0;
      });

      const teamMods = this.modifiers().filter(m => m.teamId === team.id);
      const modsSum = teamMods.reduce((sum, m) => sum + (m.type === 'bonus' ? m.amount : -m.amount), 0);

      return {
        ...team,
        rawAverage: totalSum,
        modifiers: teamMods,
        finalScore: Math.max(0, totalSum + modsSum)
      };
    }).sort((a, b) => b.finalScore - a.finalScore);
  });

  getScore(teamId: number, criterionId: number): number {
    return this.globalScores()[this.currentJudgeId]?.[teamId]?.[criterionId] || 0;
  }

  updateScore(teamId: number, criterionId: number, value: string | number) {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return;

    this.globalScores.update(scores => {
      const judgeScores = scores[this.currentJudgeId] || {};
      const teamScores = judgeScores[teamId] || {};
      return {
        ...scores,
        [this.currentJudgeId]: {
          ...judgeScores,
          [teamId]: { ...teamScores, [criterionId]: numValue }
        }
      };
    });
  }

  saveEvaluation() {
    this.selectedTeamId.set(null);
  }

  addCriterion() {
    if (!this.newCriterion.name) return;
    this.criteria.update(c => [...c, {
      id: Date.now(),
      trackId: this.selectedTrack(),
      name: this.newCriterion.name,
      maxScore: this.newCriterion.maxScore
    }]);
    this.newCriterion = { name: '', maxScore: 10 };
  }

  deleteCriterion(id: number) {
    this.criteria.update(c => c.filter(item => item.id !== id));
  }

  applyModifier() {
    if (!this.newModifier.reason || this.newModifier.amount <= 0) return;
    this.modifiers.update(m => [...m, { id: Date.now(), ...this.newModifier }]);
    this.isModifierModalOpen.set(false);
    this.newModifier = { teamId: this.teams[0].id, type: 'penalty', amount: 0, reason: '' };
  }
}
