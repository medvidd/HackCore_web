import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-participant-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './participant-dashboard.component.html',
  styleUrls: ['./participant-dashboard.component.scss']
})
export class ParticipantDashboardComponent implements OnInit, OnDestroy {
  // ДОДАНО: масив стадій для Dev Mode Switcher, щоб Angular знав типи
  readonly stages: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

  // DEV: Перемикачі станів
  currentStage: 1 | 2 | 3 | 4 = 1;
  isCheckedIn: boolean = false;
  isTimerRunning: boolean = false;
  teamStatus: 'pending' | 'approved' | 'rejected' = 'approved';

  hackathonName: string = 'HackCore 2026';

  qualificationLink: string = '';
  timeRemaining: string = '';
  private timerInterval: any;

  status = {
    currentStage: 1,
    teamId: null,
    qualificationDeadline: '2026-06-10T23:59:59',
    qualificationSubmitted: false,
    track: {
      name: 'Artificial Intelligence',
      qualificationGuidelines: `# Qualification Task: AI Chatbot Prototype\n\n## Objective\nBuild a simple AI-powered chatbot that can answer questions about a specific topic.\n\n## Requirements\n- Use any AI/ML framework (TensorFlow, PyTorch, OpenAI API, etc.)\n- Implement at least 5 different question-answer pairs\n- Deploy the chatbot and provide a working demo link\n- Write a brief README explaining your approach\n\n## Submission\nProvide a link to your GitHub repository or deployed demo.`,
    },
    timerEndTime: '2026-06-08T18:00:00',
    nextEvent: {
      name: 'Lunch Break',
      time: '2026-06-08T12:30:00',
      location: 'Main Hall'
    },
    teamProgress: {
      todo: 3,
      inProgress: 5,
      done: 4,
      dropped: 0,
    },
    latestAnnouncement: {
      title: 'WiFi Password Updated',
      message: 'The WiFi password has been changed for security. New password: HackCore2026!',
    },
    deliverables: [
      { id: 1, name: 'GitHub Repository', completed: false, required: true },
      { id: 2, name: 'Live Demo URL', completed: false, required: true },
      { id: 3, name: 'Presentation Deck', completed: false, required: true },
      { id: 4, name: 'Demo Video (5 min)', completed: false, required: false },
    ],
  };

  constructor(private sanitizer: DomSanitizer, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.startTimerLogic();
  }

  ngOnDestroy(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  // Логіка для Dev Mode
  setCurrentStage(stage: 1 | 2 | 3 | 4) {
    this.currentStage = stage;
    this.startTimerLogic();
  }

  startTimerLogic() {
    if (this.timerInterval) clearInterval(this.timerInterval);

    if (this.currentStage === 4) {
      this.timerInterval = setInterval(() => {
        if (!this.isTimerRunning) return;

        const now = new Date().getTime();
        const end = new Date(this.status.timerEndTime).getTime();
        const distance = end - now;

        if (distance < 0) {
          this.timeRemaining = '00:00:00';
          clearInterval(this.timerInterval);
        } else {
          const hours = Math.floor(distance / (1000 * 60 * 60));
          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);
          this.timeRemaining =
            `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }
      }, 1000);
    }
  }

  handleQualificationSubmit() {
    this.status.qualificationSubmitted = true;
  }

  getTimeUntilDeadline(): string {
    const now = new Date().getTime();
    const deadline = new Date(this.status.qualificationDeadline).getTime();
    const distance = deadline - now;

    if (distance < 0) return 'Expired';

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days}d ${hours}h remaining`;
    return `${hours}h remaining`;
  }

  getTimeUntilEvent(): string {
    const now = new Date().getTime();
    const eventTime = new Date(this.status.nextEvent.time).getTime();
    const distance = eventTime - now;

    if (distance < 0) return 'Now';

    const hours = Math.floor(distance / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) return `In ${hours}h ${minutes}m`;
    return `In ${minutes}m`;
  }

  get parsedGuidelines(): SafeHtml {
    let html = this.status.track.qualificationGuidelines
      .replace(/^# (.*$)/gim, '<h1 class="md-h1">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="md-h2">$1</h2>')
      .replace(/^\- (.*$)/gim, '<li class="md-li">$1</li>');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  get completionPercentage(): number {
    const total = this.status.teamProgress.todo + this.status.teamProgress.inProgress + this.status.teamProgress.done + this.status.teamProgress.dropped;
    return total > 0 ? Math.round((this.status.teamProgress.done / total) * 100) : 0;
  }
}
