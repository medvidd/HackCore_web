import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'dropped';

export interface Task {
  id: number;
  title: string;
  description: string;
  assignee: string;
  status: TaskStatus;
}

export interface ProjectResources {
  github: string;
  figma: string;
}

@Component({
  selector: 'app-workspace-board',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './workspace-board.component.html',
  styleUrls: ['./workspace-board.component.scss']
})
export class WorkspaceBoardComponent implements OnInit {
  activeTab: 'challenge' | 'kanban' = 'challenge';

  // --- Ресурси проєкту ---
  isEditingResources = false;
  resources: ProjectResources = {
    github: 'https://github.com/team-alpha/healthcare-ai',
    figma: 'https://figma.com/file/abc123'
  };

  // --- Таски ---
  tasks: Task[] = [
    { id: 1, title: 'Set up project structure', description: 'Initialize React app and backend API', assignee: 'John', status: 'done' },
    { id: 2, title: 'Implement symptom checker UI', description: 'Create form for symptom input', assignee: 'Sarah', status: 'done' },
    { id: 3, title: 'Integrate ML model', description: 'Connect TensorFlow model to backend', assignee: 'Mike', status: 'in_progress' },
    { id: 4, title: 'Build doctor recommendation algorithm', description: 'Match symptoms to specialists', assignee: 'Alice', status: 'in_progress' },
    { id: 5, title: 'Design appointment scheduling', description: 'Calendar UI and booking logic', assignee: '', status: 'todo' },
    { id: 6, title: 'Create health records database schema', description: 'Design and implement database tables', assignee: '', status: 'todo' },
    { id: 7, title: 'Deploy to production', description: 'Set up CI/CD and cloud hosting', assignee: '', status: 'todo' },
  ];

  draggedTaskId: number | null = null;

  // --- Стан Модалок ---
  isTaskModalOpen = false;
  isDeleteModalOpen = false;
  taskToDeleteId: number | null = null;
  editingTaskId: number | null = null;

  taskForm!: FormGroup;

  // --- Markdown (Мокові дані) ---
  rawBrief = `# Main Challenge: Healthcare AI Assistant

## Mission
Build an AI-powered healthcare assistant that helps patients understand their symptoms and find appropriate care.

## Core Features
1. Symptom checker with ML-based analysis
2. Doctor/clinic recommendation system
3. Appointment scheduling interface

Good luck! 🚀`;

  parsedBrief: SafeHtml = '';

  constructor(private sanitizer: DomSanitizer, private fb: FormBuilder) {
    this.initForm();
  }

  ngOnInit() {
    this.parsedBrief = this.parseMarkdown(this.rawBrief);
  }

  private initForm() {
    this.taskForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(300)]],
      assignee: ['', [Validators.maxLength(50)]],
      status: ['todo', Validators.required]
    });
  }

  // --- Управління ресурсами ---
  toggleEditResources() {
    if (this.isEditingResources) {
      console.log('Saved resources:', this.resources);
    }
    this.isEditingResources = !this.isEditingResources;
  }

  // --- Drag & Drop логіка ---
  getTasksByStatus(status: TaskStatus): Task[] {
    return this.tasks.filter(t => t.status === status);
  }

  onDragStart(taskId: number) {
    this.draggedTaskId = taskId;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onDrop(status: TaskStatus) {
    if (this.draggedTaskId === null) return;
    const taskIndex = this.tasks.findIndex(t => t.id === this.draggedTaskId);
    if (taskIndex !== -1) {
      this.tasks[taskIndex].status = status;
      this.tasks = [...this.tasks];
    }
    this.draggedTaskId = null;
  }

  // --- Task Modal (Create & Edit) ---
  openTaskModal(status: TaskStatus = 'todo', taskToEdit?: Task) {
    if (taskToEdit) {
      this.editingTaskId = taskToEdit.id;
      this.taskForm.patchValue({
        title: taskToEdit.title,
        description: taskToEdit.description,
        assignee: taskToEdit.assignee,
        status: taskToEdit.status
      });
    } else {
      this.editingTaskId = null;
      this.taskForm.reset({ status: status });
    }
    this.isTaskModalOpen = true;
  }

  closeTaskModal() {
    this.isTaskModalOpen = false;
    this.editingTaskId = null;
    this.taskForm.reset();
  }

  saveTask() {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const formVal = this.taskForm.value;

    if (this.editingTaskId) {
      // Оновлення
      const index = this.tasks.findIndex(t => t.id === this.editingTaskId);
      if (index !== -1) {
        this.tasks[index] = { ...this.tasks[index], ...formVal };
      }
    } else {
      // Створення
      const newTask: Task = {
        id: Date.now(),
        title: formVal.title,
        description: formVal.description || '',
        assignee: formVal.assignee || '',
        status: formVal.status
      };
      this.tasks.push(newTask);
    }

    this.tasks = [...this.tasks]; // Trigger UI update
    this.closeTaskModal();
  }

  // --- Delete Modal ---
  openDeleteModal(taskId: number) {
    this.taskToDeleteId = taskId;
    this.isDeleteModalOpen = true;
  }

  closeDeleteModal() {
    this.isDeleteModalOpen = false;
    this.taskToDeleteId = null;
  }

  confirmDeleteTask() {
    if (this.taskToDeleteId !== null) {
      this.tasks = this.tasks.filter(t => t.id !== this.taskToDeleteId);
    }
    this.closeDeleteModal();
  }

  // --- Хелпери ---
  get f() { return this.taskForm.controls; }

  private parseMarkdown(text: string): SafeHtml {
    let html = text
      .replace(/^# (.*$)/gim, '<h1 class="md-h1">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="md-h2">$1</h2>')
      .replace(/^\d+\. (.*$)/gim, '<li class="md-li">$1</li>');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
