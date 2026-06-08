import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// ==========================================
// Інтерфейси (відповідають DTO з бекенду)
// ==========================================

export interface ProjectResourcesDto {
  github?: string | null;
  figma?: string | null;
}

export interface WorkspaceTaskDto {
  id: string; // Guid з бекенду приходить як string
  title: string;
  description?: string | null;
  status: string; // 'todo', 'in_progress', 'done', 'dropped'
  orderIndex: number;
  assigneeId?: string | null;
  assigneeName?: string | null;
}

export interface WorkspaceTeamMemberDto {
  id: string;
  name: string;
}

export interface WorkspaceBoardDto {
  mainTaskGuidelines?: string | null;
  resources: ProjectResourcesDto;
  tasks: WorkspaceTaskDto[];
  teamMembers: WorkspaceTeamMemberDto[]; // <--- ДОДАНО
}

export interface SaveWorkspaceTaskDto {
  title: string;
  description?: string | null;
  assigneeId?: string | null;
  status: string;
}

export interface UpdateTaskPositionDto {
  taskId: string;
  status: string;
  orderIndex: number;
}

// ==========================================
// Сервіс
// ==========================================

@Injectable({
  providedIn: 'root'
})
export class WorkspaceService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  constructor(private http: HttpClient) {}

  // 1. Отримати всі дані для дошки
  getWorkspaceBoard(hackathonId: string): Observable<WorkspaceBoardDto> {
    return this.http.get<WorkspaceBoardDto>(`${this.apiUrl}/${hackathonId}/workspace`);
  }

  // 2. Оновити лінки (Github, Figma)
  updateResources(hackathonId: string, resources: ProjectResourcesDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/workspace/resources`, resources);
  }

  // 3. Створити завдання
  createTask(hackathonId: string, task: SaveWorkspaceTaskDto): Observable<WorkspaceTaskDto> {
    return this.http.post<WorkspaceTaskDto>(`${this.apiUrl}/${hackathonId}/workspace/tasks`, task);
  }

  // 4. Оновити завдання (текст, виконавець)
  updateTask(hackathonId: string, taskId: string, task: SaveWorkspaceTaskDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/workspace/tasks/${taskId}`, task);
  }

  // 5. Видалити завдання
  deleteTask(hackathonId: string, taskId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/workspace/tasks/${taskId}`);
  }

  // 6. Оновити порядок карток (Drag & Drop)
  reorderTasks(hackathonId: string, tasks: UpdateTaskPositionDto[]): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${hackathonId}/workspace/tasks/reorder`, { tasks });
  }
}
