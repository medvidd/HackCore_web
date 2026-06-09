import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject } from 'rxjs';

export interface TimerPayload {
  status: string;          // 'NotStarted' | 'Running' | 'Paused' | 'Finished'
  remainingSeconds: number;
  serverUtcNow: string;    // ISO string — для компенсації мережевої затримки
}

@Injectable({
  providedIn: 'root'
})
export class SignalrService {
  private hubConnection: signalR.HubConnection | undefined;

  // ─── Існуючі події ────────────────────────────────────────────────────
  public hackathonUpdated$ = new Subject<string>();
  public hackathonDeleted$ = new Subject<string>();
  public userRemovedFromHackathon$ = new Subject<{ hackathonId: string; userId: string }>();

  // ─── Нова подія синхронізації таймера ────────────────────────────────
  public timerUpdated$ = new Subject<TimerPayload>();

  public teamStatusUpdated$ = new Subject<{ teamId: string, status: string }>();
  public participantCheckInUpdated$ = new Subject<{ memberId: string, isPresent: boolean }>();

  public tracksUpdated$ = new Subject<void>();
  public trackGuidelinesUpdated$ = new Subject<string>(); // передаємо trackId
  public scheduleUpdated$ = new Subject<void>();
  public eventNotificationReceived$ = new Subject<{ eventId: string, message: string }>();

  // ─── Події для Judging ──────────────────────────────────────────────
  public criteriaUpdated$ = new Subject<void>();
  public leaderboardUpdated$ = new Subject<void>();

  public newAnnouncement$ = new Subject<any>();
  public newHelpRequest$ = new Subject<any>();
  public helpRequestResolved$ = new Subject<string>();
  public yourRequestResolved$ = new Subject<string>();

  public participantProfileUpdated$ = new Subject<{ memberId: string; description: string; skills: string[]; phoneNumber?: string }>();

  public workspaceResourcesUpdated$ = new Subject<any>();
  public workspaceTaskCreated$ = new Subject<any>(); // WorkspaceTaskDto
  public workspaceTaskUpdated$ = new Subject<{taskId: string, data: any}>();
  public workspaceTaskDeleted$ = new Subject<string>();
  public workspaceTasksReordered$ = new Subject<any[]>();

  // ─── Події для Team Hub (Matchmaking) ──────────────────────────────
  public hubIncomingRequestReceived$ = new Subject<void>();
  public hubInvitationReceived$ = new Subject<void>();
  public hubTeamMemberJoined$ = new Subject<string>(); // передаємо memberId
  public hubTeamsListUpdated$ = new Subject<void>();
  public hubTeamSettingsUpdated$ = new Subject<void>();
  public hubTeamMemberKicked$ = new Subject<string>(); // передаємо memberId
  public hubYouWereKicked$ = new Subject<void>();
  public hubTeamMemberLeft$ = new Subject<string>(); // передаємо memberId

  public dashboardStateChanged$ = new Subject<void>();

  // Зберігаємо поточний hackathonId, щоб при перепідключенні знову зайти в групу
  private currentHackathonId: string | null = null;

  public startConnection() {
    if (
      this.hubConnection?.state === signalR.HubConnectionState.Connected ||
      this.hubConnection?.state === signalR.HubConnectionState.Connecting
    ) {
      return;
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5214/hackathonHub')
      .withAutomaticReconnect()
      .build();

    // При автоматичному перепідключенні — знову входимо в групу хакатону
    this.hubConnection.onreconnected(async () => {
      console.log('SignalR reconnected');
      if (this.currentHackathonId) {
        await this.joinHackathonGroup(this.currentHackathonId);
      }
    });

    this.hubConnection
      .start()
      .then(() => {
        console.log('SignalR Connection Started!');
        // Якщо є активний хакатон — одразу приєднуємося до групи
        if (this.currentHackathonId) {
          this.joinHackathonGroup(this.currentHackathonId);
        }
      })
      .catch(err => console.error('SignalR connection error:', err));

    // ─── Підписки на події від сервера ───────────────────────────────

    this.hubConnection.on('HackathonUpdated', (hackathonId: string) => {
      this.hackathonUpdated$.next(hackathonId);
    });

    this.hubConnection.on('HackathonDeleted', (hackathonId: string) => {
      this.hackathonDeleted$.next(hackathonId);
    });

    this.hubConnection.on('UserRemovedFromHackathon', (hackathonId: string, userId: string) => {
      this.userRemovedFromHackathon$.next({ hackathonId, userId });
    });

    // Нова подія — оновлення таймера
    this.hubConnection.on('TimerUpdated', (payload: TimerPayload) => {
      this.timerUpdated$.next(payload);
    });

    this.hubConnection.on('TeamStatusUpdated', (teamId: string, status: string) => {
      this.teamStatusUpdated$.next({ teamId, status });
    });

    this.hubConnection.on('ParticipantCheckInUpdated', (memberId: string, isPresent: boolean) => {
      this.participantCheckInUpdated$.next({ memberId, isPresent });
    });

    // Події для вкладки Tracks & Schedule
    this.hubConnection.on('TracksUpdated', () => {
      this.tracksUpdated$.next();
    });

    this.hubConnection.on('TrackGuidelinesUpdated', (trackId: string) => {
      this.trackGuidelinesUpdated$.next(trackId);
    });

    this.hubConnection.on('ScheduleUpdated', () => {
      this.scheduleUpdated$.next();
    });

    this.hubConnection.on('ReceiveEventNotification', (eventId: string, message: string) => {
      this.eventNotificationReceived$.next({ eventId, message });
    });

    // Події для Judging
    this.hubConnection.on('CriteriaUpdated', () => {
      this.criteriaUpdated$.next();
    });

    this.hubConnection.on('LeaderboardUpdated', () => {
      this.leaderboardUpdated$.next();
    });


    this.hubConnection.on('NewAnnouncement', (announcement: any) => {
      this.newAnnouncement$.next(announcement);
    });

    this.hubConnection.on('NewHelpRequest', (request: any) => {
      this.newHelpRequest$.next(request);
    });

    this.hubConnection.on('HelpRequestResolved', (id: string) => {
      this.helpRequestResolved$.next(id);
    });

    this.hubConnection.on('YourRequestResolved', (id: string) => {
      this.yourRequestResolved$.next(id);
    });

    this.hubConnection.on('ParticipantProfileUpdated', (data) => {
      this.participantProfileUpdated$.next(data);
    });

    // ─── Підписки на події Workspace ───────────────────────────────────
    this.hubConnection.on('WorkspaceResourcesUpdated', (dto: any) => {
      this.workspaceResourcesUpdated$.next(dto);
    });

    this.hubConnection.on('WorkspaceTaskCreated', (taskDto: any) => {
      this.workspaceTaskCreated$.next(taskDto);
    });

    this.hubConnection.on('WorkspaceTaskUpdated', (taskId: string, dto: any) => {
      this.workspaceTaskUpdated$.next({ taskId, data: dto });
    });

    this.hubConnection.on('WorkspaceTaskDeleted', (taskId: string) => {
      this.workspaceTaskDeleted$.next(taskId);
    });

    this.hubConnection.on('WorkspaceTasksReordered', (tasks: any[]) => {
      this.workspaceTasksReordered$.next(tasks);
    });

    // ─── Підписки на події Team Hub ────────────────────────────────────
    this.hubConnection.on('HubIncomingRequestReceived', () => {
      this.hubIncomingRequestReceived$.next();
    });

    this.hubConnection.on('HubInvitationReceived', () => {
      this.hubInvitationReceived$.next();
    });

    this.hubConnection.on('HubTeamMemberJoined', (memberId: string) => {
      this.hubTeamMemberJoined$.next(memberId);
    });

    this.hubConnection.on('HubTeamsListUpdated', () => {
      this.hubTeamsListUpdated$.next();
    });

    this.hubConnection.on('HubTeamSettingsUpdated', () => {
      this.hubTeamSettingsUpdated$.next();
    });

    this.hubConnection.on('HubTeamMemberKicked', (memberId: string) => {
      this.hubTeamMemberKicked$.next(memberId);
    });

    this.hubConnection.on('HubYouWereKicked', () => {
      this.hubYouWereKicked$.next();
    });

    this.hubConnection.on('HubTeamMemberLeft', (memberId: string) => {
      this.hubTeamMemberLeft$.next(memberId);
    });

    this.hubConnection.on('DashboardStateChanged', () => {
      this.dashboardStateChanged$.next();
    });
  }

  // ─── Групи SignalR ────────────────────────────────────────────────────

  public async joinOrganizerGroup(hackathonId: string): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      await this.hubConnection.invoke('JoinOrganizerGroup', hackathonId);
      console.log(`Joined SignalR group: hackathon-${hackathonId}-organizers`);
    }
  }

  public async joinHackathonGroup(hackathonId: string): Promise<void> {
    this.currentHackathonId = hackathonId;
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      await this.hubConnection.invoke('JoinHackathonGroup', hackathonId);
      console.log(`Joined SignalR group: hackathon-${hackathonId}`);
    }
  }

  public async leaveHackathonGroup(hackathonId: string): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      await this.hubConnection.invoke('LeaveHackathonGroup', hackathonId);
    }
    if (this.currentHackathonId === hackathonId) {
      this.currentHackathonId = null;
    }
  }

  public async joinTeamGroup(teamId: string): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      await this.hubConnection.invoke('JoinTeamGroup', teamId);
      console.log(`Joined SignalR group: team-${teamId}`);
    }
  }

  public async leaveTeamGroup(teamId: string): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      await this.hubConnection.invoke('LeaveTeamGroup', teamId);
    }
  }

  public async joinUserGroup(userId: string): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      await this.hubConnection.invoke('JoinUserGroup', userId);
      console.log(`Joined SignalR group: user-${userId}`);
    }
  }

  public stopConnection() {
    if (this.hubConnection) {
      this.hubConnection.stop();
    }
  }
}
