import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ParticipantProfileService, ParticipantProfileDto } from '../../../services/participant-profile.service';
import { HackathonService } from '../../../services/hackathon.service'; // Додано імпорт

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './my-profile.component.html',
  styleUrls: ['./my-profile.component.scss']
})
export class MyProfileComponent implements OnInit, OnDestroy {
  hackathonId: string | null = null;
  themeColor: string = '#00FF66'; // Значення за замовчуванням

  // Дані користувача
  user: ParticipantProfileDto = {
    firstName: 'Loading...',
    lastName: '',
    email: 'loading...',
    phoneNumber: '',
    description: '',
    skills: []
  };

  // Робочі змінні для форми редагування
  editDescription: string = '';
  editSkills: string[] = [];
  skillInput: string = '';

  previewMode: boolean = false;
  isLoading: boolean = true;
  isSaving: boolean = false;

  private subs: Subscription[] = [];

  constructor(
    private route: ActivatedRoute,
    private profileService: ParticipantProfileService,
    private hackathonService: HackathonService // Інжектовано HackathonService
  ) {}

  ngOnInit(): void {
    // 1. Отримуємо hackathonId з батьківського роута (WorkspaceLayout)
    this.subs.push(
      this.route.parent!.paramMap.subscribe(params => {
        this.hackathonId = params.get('id');
        if (this.hackathonId) {
          this.loadProfile(this.hackathonId);
          this.loadThemeColor(this.hackathonId); // Завантажуємо колір теми
        }
      })
    );

    // 2. Підписуємось на реактивний стан профілю
    this.subs.push(
      this.profileService.myProfile$.subscribe(profile => {
        if (profile) {
          this.user = profile;
          // Ініціалізуємо робочі змінні для форми редагування
          this.editDescription = profile.description || '';
          this.editSkills = [...(profile.skills || [])];
          this.isLoading = false;
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  private loadProfile(hackathonId: string): void {
    this.isLoading = true;
    this.subs.push(
      this.profileService.fetchMyProfile(hackathonId).subscribe({
        error: (err) => {
          console.error('Failed to load profile', err);
          this.isLoading = false;
        }
      })
    );
  }

  private loadThemeColor(hackathonId: string): void {
    this.subs.push(
      this.hackathonService.getHackathonDetails(hackathonId).subscribe(res => {
        this.themeColor = res.themeColorHex || '#00FF66';
      })
    );
  }

  // Обчислення віку
  calculateAge(birthday: string | undefined): number | null {
    if (!birthday) return null;
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }

  // Керування скілами
  handleAddSkill(): void {
    const trimmed = this.skillInput.trim();
    if (trimmed && !this.editSkills.includes(trimmed)) {
      this.editSkills.push(trimmed);
      this.skillInput = '';
    }
  }

  handleRemoveSkill(skillToRemove: string): void {
    this.editSkills = this.editSkills.filter(s => s !== skillToRemove);
  }

  togglePreviewMode(): void {
    this.previewMode = !this.previewMode;
  }

  // Збереження
  handleSave(): void {
    if (!this.hackathonId || this.isSaving) return;

    this.isSaving = true;

    const updateData = {
      description: this.editDescription,
      skills: this.editSkills
    };

    this.profileService.updateMyProfile(this.hackathonId, updateData).subscribe({
      next: () => {
        this.isSaving = false;
        // Опціонально: можна додати Toast або автоматично перемкнути в Preview Mode
        this.previewMode = true;
      },
      error: (err) => {
        console.error('Profile save error', err);
        this.isSaving = false;
      }
    });
  }
}
