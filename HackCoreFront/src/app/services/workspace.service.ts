import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';


export interface ProjectResourcesDto {
  github?: string | null;
  figma?: string | null;
}

export interface WorkspaceTaskDto {
  id: string;
  title: string;
  description?: string | null;
  status: string;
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
  teamMembers: WorkspaceTeamMemberDto[];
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


@Injectable({
  providedIn: 'root'
})
export class WorkspaceService {
  private apiUrl = 'http://localhost:5214/api/hackathons';

  constructor(private http: HttpClient) {}

  getWorkspaceBoard(hackathonId: string): Observable<WorkspaceBoardDto> {
    return this.http.get<WorkspaceBoardDto>(`${this.apiUrl}/${hackathonId}/workspace`);
  }

  updateResources(hackathonId: string, resources: ProjectResourcesDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/workspace/resources`, resources);
  }

  createTask(hackathonId: string, task: SaveWorkspaceTaskDto): Observable<WorkspaceTaskDto> {
    return this.http.post<WorkspaceTaskDto>(`${this.apiUrl}/${hackathonId}/workspace/tasks`, task);
  }

  updateTask(hackathonId: string, taskId: string, task: SaveWorkspaceTaskDto): Observable<any> {
    return this.http.put(`${this.apiUrl}/${hackathonId}/workspace/tasks/${taskId}`, task);
  }

  deleteTask(hackathonId: string, taskId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${hackathonId}/workspace/tasks/${taskId}`);
  }

  reorderTasks(hackathonId: string, tasks: UpdateTaskPositionDto[]): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${hackathonId}/workspace/tasks/reorder`, { tasks });
  }
}
