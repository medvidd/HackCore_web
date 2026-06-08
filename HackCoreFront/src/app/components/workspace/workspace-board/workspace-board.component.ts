import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { WorkspaceService, WorkspaceBoardDto, WorkspaceTaskDto, ProjectResourcesDto, SaveWorkspaceTaskDto, WorkspaceTeamMemberDto } from '../../../services/workspace.service';
import { SignalrService } from '../../../services/signalr.service';

@Component({
  selector: 'app-workspace-board',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './workspace-board.component.html',
  styleUrls: ['./workspace-board.component.scss']
})
export class WorkspaceBoardComponent implements OnInit, OnDestroy {
  hackathonId: string = '';
  teamId: string | null = null;
  activeTab: 'challenge' | 'kanban' = 'challenge';

  isLoading = true;

  // --- Стан даних ---
  isEditingResources = false;
  resources: ProjectResourcesDto = { github: '', figma: '' };
  tasks: WorkspaceTaskDto[] = [];
  teamMembers: WorkspaceTeamMemberDto[] = []; // <--- Список для dropdown

  rawBrief: string = '';
  parsedBrief: SafeHtml = '';

  draggedTaskId: string | null = null;

  isTaskModalOpen = false;
  isDeleteModalOpen = false;
  taskToDeleteId: string | null = null;
  editingTaskId: string | null = null;
  isSubmitting = false;

  taskForm!: FormGroup;
  private subs: Subscription[] = [];

  constructor(
    private sanitizer: DomSanitizer,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private workspaceService: WorkspaceService,
    private signalR: SignalrService
  ) {
    this.initForm();
  }

  ngOnInit() {
    this.route.parent?.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.hackathonId = id;
        this.loadBoardData();
      }
    });

    this.setupSignalRListeners();
  }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
    if (this.teamId) {
      this.signalR.leaveTeamGroup(this.teamId);
    }
  }

  private initForm() {
    this.taskForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(2000)]],
      assigneeId: [null], // <--- Додано для Dropdown
      status: ['todo', Validators.required]
    });
  }

  private loadBoardData() {
    this.isLoading = true;
    this.workspaceService.getWorkspaceBoard(this.hackathonId).subscribe({
      next: (data: WorkspaceBoardDto) => {
        this.rawBrief = data.mainTaskGuidelines || 'No guidelines provided for this track yet.';
        this.parsedBrief = this.parseMarkdown(this.rawBrief);

        this.resources = data.resources || { github: '', figma: '' };
        this.tasks = data.tasks || [];
        this.teamMembers = data.teamMembers || []; // Отримуємо учасників

        if ((data as any).teamId) {
          this.teamId = (data as any).teamId;
          this.signalR.joinTeamGroup(this.teamId!);
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load workspace', err);
        this.isLoading = false;
      }
    });
  }

  private setupSignalRListeners() {
    this.subs.push(
      this.signalR.workspaceResourcesUpdated$.subscribe(res => this.resources = res),
      this.signalR.workspaceTaskCreated$.subscribe((newTask: WorkspaceTaskDto) => this.tasks = [...this.tasks, newTask]),
      this.signalR.workspaceTaskUpdated$.subscribe(({taskId, data}) => {
        const index = this.tasks.findIndex(t => t.id === taskId);
        if (index !== -1) {
          this.tasks[index] = { ...this.tasks[index], ...data };
          this.tasks = [...this.tasks];
        }
      }),
      this.signalR.workspaceTaskDeleted$.subscribe((taskId: string) => this.tasks = this.tasks.filter(t => t.id !== taskId)),
      this.signalR.workspaceTasksReordered$.subscribe((updates: any[]) => {
        updates.forEach(update => {
          const task = this.tasks.find(t => t.id === update.taskId);
          if (task) {
            task.status = update.status;
            task.orderIndex = update.orderIndex;
          }
        });
        this.tasks = [...this.tasks];
      })
    );
  }

  toggleEditResources() {
    if (this.isEditingResources) {
      this.workspaceService.updateResources(this.hackathonId, this.resources).subscribe({
        next: () => this.isEditingResources = false,
        error: (err) => alert('Failed to save links')
      });
    } else {
      this.isEditingResources = true;
    }
  }

  // Використовуємо 'inprogress' замість 'in_progress', щоб метчилося з бекендом
  getTasksByStatus(status: string): WorkspaceTaskDto[] {
    return this.tasks
      .filter(t => t.status === status)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }

  onDragStart(taskId: string) { this.draggedTaskId = taskId; }
  onDragOver(event: DragEvent) { event.preventDefault(); }

  onDrop(status: string) {
    if (!this.draggedTaskId) return;

    const task = this.tasks.find(t => t.id === this.draggedTaskId);
    if (!task || task.status === status) return;

    task.status = status;
    const colTasks = this.tasks.filter(t => t.status === status);
    const maxOrder = colTasks.length > 0 ? Math.max(...colTasks.map(t => t.orderIndex)) : -1;
    task.orderIndex = maxOrder + 1;

    this.tasks = [...this.tasks];

    this.workspaceService.reorderTasks(this.hackathonId, [{
      taskId: task.id,
      status: task.status,
      orderIndex: task.orderIndex
    }]).subscribe({ error: (err) => console.error('Failed to reorder', err) });

    this.draggedTaskId = null;
  }

  openTaskModal(status: string = 'todo', taskToEdit?: WorkspaceTaskDto) {
    if (taskToEdit) {
      this.editingTaskId = taskToEdit.id;
      this.taskForm.patchValue({
        title: taskToEdit.title,
        description: taskToEdit.description,
        assigneeId: taskToEdit.assigneeId,
        status: taskToEdit.status
      });
    } else {
      this.editingTaskId = null;
      this.taskForm.reset({ status: status, assigneeId: null });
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

    this.isSubmitting = true;
    const formVal: SaveWorkspaceTaskDto = this.taskForm.value;

    // Шукаємо ім'я для UI
    const assignee = this.teamMembers.find(m => m.id === formVal.assigneeId);

    if (this.editingTaskId) {
      this.workspaceService.updateTask(this.hackathonId, this.editingTaskId, formVal).subscribe({
        next: () => {
          this.isSubmitting = false;

          // Локальне оновлення для миттєвого відображення AssigneeName
          const t = this.tasks.find(x => x.id === this.editingTaskId);
          if (t) {
            t.title = formVal.title;
            t.description = formVal.description;
            t.status = formVal.status;
            t.assigneeId = formVal.assigneeId;
            t.assigneeName = assignee ? assignee.name : null;
          }
          this.closeTaskModal();
        },
        error: (err) => { console.error(err); this.isSubmitting = false; }
      });
    } else {
      this.workspaceService.createTask(this.hackathonId, formVal).subscribe({
        next: (newTask) => {
          this.isSubmitting = false;
          this.closeTaskModal();
          if (!this.tasks.find(t => t.id === newTask.id)) {
            newTask.assigneeName = assignee ? assignee.name : null; // Додаємо ім'я
            this.tasks = [...this.tasks, newTask];
          }
        },
        error: (err) => { console.error(err); this.isSubmitting = false; }
      });
    }
  }

  openDeleteModal(taskId: string) {
    this.taskToDeleteId = taskId;
    this.isDeleteModalOpen = true;
  }

  closeDeleteModal() {
    this.isDeleteModalOpen = false;
    this.taskToDeleteId = null;
  }

  confirmDeleteTask() {
    if (!this.taskToDeleteId) return;

    this.isSubmitting = true;
    this.workspaceService.deleteTask(this.hackathonId, this.taskToDeleteId).subscribe({
      next: () => {
        this.tasks = this.tasks.filter(t => t.id !== this.taskToDeleteId);
        this.isSubmitting = false;
        this.closeDeleteModal();
      },
      error: (err) => { console.error(err); this.isSubmitting = false; }
    });
  }

  get f() { return this.taskForm.controls; }

  private parseMarkdown(text: string): SafeHtml {
    let html = text
      .replace(/^# (.*$)/gim, '<h1 class="md-h1">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="md-h2">$1</h2>')
      .replace(/^\d+\. (.*$)/gim, '<li class="md-li">$1</li>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="md-strong">$1</strong>')
      .replace(/\n/g, '<br>');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
