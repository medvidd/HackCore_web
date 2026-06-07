import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  birthday?: string;
}

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './my-profile.component.html',
  styleUrls: ['./my-profile.component.scss']
})
export class MyProfileComponent implements OnInit {
  user: UserProfile = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'qwer@sdf',
    phone: '+1 (555) 123-4567',
    birthday: '1998-03-15'
  };

  description: string = 'Full-stack developer passionate about AI and web technologies. Love building scalable applications and learning new frameworks.';
  skills: string[] = ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Python', 'Machine Learning'];
  skillInput: string = '';
  previewMode: boolean = false;

  ngOnInit(): void {}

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

  handleAddSkill(): void {
    const trimmed = this.skillInput.trim();
    if (trimmed && !this.skills.includes(trimmed)) {
      this.skills.push(trimmed);
      this.skillInput = '';
    }
  }

  handleRemoveSkill(skillToRemove: string): void {
    this.skills = this.skills.filter(s => s !== skillToRemove);
  }

  togglePreviewMode(): void {
    this.previewMode = !this.previewMode;
  }

  handleSave(): void {
    console.log('Saving profile:', { description: this.description, skills: this.skills });
    // Тут буде логіка API-запиту для збереження
  }
}
