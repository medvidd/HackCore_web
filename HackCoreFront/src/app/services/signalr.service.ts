import { Injectable, NgZone } from '@angular/core';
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

  // 💡 Внутрішній стейт для надійної синхронізації груп при підключенні/реконнекті
  private currentHackathonId: string | null = null;
  private isOrganizer: boolean = false;
  private currentTeamId: string | null = null;

  // Події
  public hackathonUpdated$ = new Subject<string>();
  public hackathonDeleted$ = new Subject<string>();
  public userRemovedFromHackathon$ = new Subject<{ hackathonId: string; userId: string }>();
  public timerUpdated$ = new Subject<TimerPayload>();
  public teamStatusUpdated$ = new Subject<{ teamId: string, status: string }>();
  public participantCheckInUpdated$ = new Subject<{ memberId: string, isPresent: boolean }>();
  public tracksUpdated$ = new Subject<void>();
  public trackGuidelinesUpdated$ = new Subject<string>();
  public scheduleUpdated$ = new Subject<void>();
  public eventNotificationReceived$ = new Subject<{ eventId: string, message: string }>();
  public criteriaUpdated$ = new Subject<void>();
  public leaderboardUpdated$ = new Subject<void>();
  public newAnnouncement$ = new Subject<any>();
  public newHelpRequest$ = new Subject<any>();
  public helpRequestResolved$ = new Subject<string>();
  public yourRequestResolved$ = new Subject<string>();
  public participantProfileUpdated$ = new Subject<{ memberId: string; description: string; skills: string[]; phoneNumber?: string }>();
  public workspaceResourcesUpdated$ = new Subject<any>();
  public workspaceTaskCreated$ = new Subject<any>();
  public workspaceTaskUpdated$ = new Subject<{taskId: string, data: any}>();
  public workspaceTaskDeleted$ = new Subject<string>();
  public workspaceTasksReordered$ = new Subject<any[]>();
  public hubIncomingRequestReceived$ = new Subject<void>();
  public hubInvitationReceived$ = new Subject<void>();
  public hubTeamMemberJoined$ = new Subject<string>();
  public hubTeamsListUpdated$ = new Subject<void>();
  public hubTeamSettingsUpdated$ = new Subject<void>();
  public hubTeamMemberKicked$ = new Subject<string>();
  public hubYouWereKicked$ = new Subject<void>();
  public hubTeamMemberLeft$ = new Subject<string>();
  public dashboardStateChanged$ = new Subject<void>();

  constructor(private zone: NgZone) {}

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

    this.hubConnection.onreconnected(async () => {
      console.log('SignalR reconnected');
      await this.syncGroups();
    });

    this.hubConnection
      .start()
      .then(async () => {
        console.log('SignalR Connection Started!');
        await this.syncGroups(); // 💡 Синхронізуємо групи, якщо методи Join викличуться раніше готовності мережі
      })
      .catch(err => console.error('SignalR connection error:', err));

    // Реєстрація слухачів подій від бекенду
    this.hubConnection.on('HackathonUpdated', (hackathonId: string) => {
      this.zone.run(() => this.hackathonUpdated$.next(hackathonId));
    });

    this.hubConnection.on('HackathonDeleted', (hackathonId: string) => {
      this.zone.run(() => this.hackathonDeleted$.next(hackathonId));
    });

    this.hubConnection.on('UserRemovedFromHackathon', (hackathonId: string, userId: string) => {
      this.zone.run(() => this.userRemovedFromHackathon$.next({ hackathonId, userId }));
    });

    this.hubConnection.on('TimerUpdated', (payload: TimerPayload) => {
      this.zone.run(() => this.timerUpdated$.next(payload));
    });

    this.hubConnection.on('TeamStatusUpdated', (teamId: string, status: string) => {
      this.zone.run(() => this.teamStatusUpdated$.next({ teamId, status }));
    });

    this.hubConnection.on('ParticipantCheckInUpdated', (memberId: string, isPresent: boolean) => {
      this.zone.run(() => this.participantCheckInUpdated$.next({ memberId, isPresent }));
    });

    this.hubConnection.on('TracksUpdated', () => {
      this.zone.run(() => this.tracksUpdated$.next());
    });

    this.hubConnection.on('TrackGuidelinesUpdated', (trackId: string) => {
      this.zone.run(() => this.trackGuidelinesUpdated$.next(trackId));
    });

    this.hubConnection.on('ScheduleUpdated', () => {
      this.zone.run(() => this.scheduleUpdated$.next());
    });

    this.hubConnection.on('ReceiveEventNotification', (eventId: string, message: string) => {
      this.zone.run(() => this.eventNotificationReceived$.next({ eventId, message }));
    });

    this.hubConnection.on('CriteriaUpdated', () => {
      this.zone.run(() => this.criteriaUpdated$.next());
    });

    this.hubConnection.on('LeaderboardUpdated', () => {
      this.zone.run(() => this.leaderboardUpdated$.next());
    });

    this.hubConnection.on('NewAnnouncement', (announcement: any) => {
      this.zone.run(() => this.newAnnouncement$.next(announcement));
    });

    this.hubConnection.on('NewHelpRequest', (request: any) => {
      this.zone.run(() => this.newHelpRequest$.next(request));
    });

    this.hubConnection.on('HelpRequestResolved', (id: string) => {
      this.zone.run(() => this.helpRequestResolved$.next(id));
    });

    this.hubConnection.on('YourRequestResolved', (id: string) => {
      this.zone.run(() => this.yourRequestResolved$.next(id));
    });

    this.hubConnection.on('ParticipantProfileUpdated', (data) => {
      this.zone.run(() => this.participantProfileUpdated$.next(data));
    });

    this.hubConnection.on('WorkspaceResourcesUpdated', (dto: any) => {
      this.zone.run(() => this.workspaceResourcesUpdated$.next(dto));
    });

    this.hubConnection.on('WorkspaceTaskCreated', (taskDto: any) => {
      this.zone.run(() => this.workspaceTaskCreated$.next(taskDto));
    });

    this.hubConnection.on('WorkspaceTaskUpdated', (taskId: string, dto: any) => {
      this.zone.run(() => this.workspaceTaskUpdated$.next({ taskId, data: dto }));
    });

    this.hubConnection.on('WorkspaceTaskDeleted', (taskId: string) => {
      this.zone.run(() => this.workspaceTaskDeleted$.next(taskId));
    });

    this.hubConnection.on('WorkspaceTasksReordered', (tasks: any[]) => {
      this.zone.run(() => this.workspaceTasksReordered$.next(tasks));
    });

    this.hubConnection.on('HubIncomingRequestReceived', () => {
      this.zone.run(() => this.hubIncomingRequestReceived$.next());
    });

    this.hubConnection.on('HubInvitationReceived', () => {
      this.zone.run(() => this.hubInvitationReceived$.next());
    });

    this.hubConnection.on('HubTeamMemberJoined', (memberId: string) => {
      this.zone.run(() => this.hubTeamMemberJoined$.next(memberId));
    });

    this.hubConnection.on('HubTeamsListUpdated', () => {
      this.zone.run(() => this.hubTeamsListUpdated$.next());
    });

    this.hubConnection.on('HubTeamSettingsUpdated', () => {
      this.zone.run(() => this.hubTeamSettingsUpdated$.next());
    });

    this.hubConnection.on('HubTeamMemberKicked', (memberId: string) => {
      this.zone.run(() => this.hubTeamMemberKicked$.next(memberId));
    });

    this.hubConnection.on('HubYouWereKicked', () => {
      this.zone.run(() => this.hubYouWereKicked$.next());
    });

    this.hubConnection.on('HubTeamMemberLeft', (memberId: string) => {
      this.zone.run(() => this.hubTeamMemberLeft$.next(memberId));
    });

    this.hubConnection.on('DashboardStateChanged', () => {
      this.zone.run(() => this.dashboardStateChanged$.next());
    });
  }

  // 💡 Безпечна синхронізація груп на основі поточного стейту користувача
  private async syncGroups() {
    if (!this.hubConnection || this.hubConnection.state !== signalR.HubConnectionState.Connected) {
      return;
    }

    try {
      if (this.currentHackathonId) {
        await this.hubConnection.invoke('JoinHackathonGroup', this.currentHackathonId);
        console.log(`Joined SignalR group: hackathon-${this.currentHackathonId}`);

        if (this.isOrganizer) {
          await this.hubConnection.invoke('JoinOrganizerGroup', this.currentHackathonId);
          console.log(`Joined SignalR group: hackathon-${this.currentHackathonId}-organizers`);
        }
      }

      if (this.currentTeamId) {
        await this.hubConnection.invoke('JoinTeamGroup', this.currentTeamId);
        console.log(`Joined SignalR group: team-${this.currentTeamId}`);
      }
    } catch (err) {
      console.error('Error syncing SignalR groups:', err);
    }
  }

  public async joinOrganizerGroup(hackathonId: string): Promise<void> {
    this.currentHackathonId = hackathonId;
    this.isOrganizer = true;
    await this.syncGroups();
  }

  public async leaveOrganizerGroup(hackathonId: string): Promise<void> {
    try {
      if (this.hubConnection?.state === signalR.HubConnectionState.Connected && this.currentHackathonId) {
        await this.hubConnection.invoke('LeaveOrganizerGroup', this.currentHackathonId);
      }
    } catch (err) {
      console.error(err);
    }
    this.isOrganizer = false;
  }

  public async joinHackathonGroup(hackathonId: string): Promise<void> {
    this.currentHackathonId = hackathonId;
    await this.syncGroups();
  }

  public async leaveHackathonGroup(hackathonId: string): Promise<void> {
    try {
      if (this.hubConnection?.state === signalR.HubConnectionState.Connected && this.currentHackathonId) {
        await this.hubConnection.invoke('LeaveHackathonGroup', this.currentHackathonId);
        if (this.isOrganizer) {
          await this.hubConnection.invoke('LeaveOrganizerGroup', this.currentHackathonId);
        }
      }
    } catch (err) {
      console.error(err);
    }
    this.currentHackathonId = null;
    this.isOrganizer = false;
    this.currentTeamId = null;
  }

  public async joinTeamGroup(teamId: string): Promise<void> {
    this.currentTeamId = teamId;
    await this.syncGroups();
  }

  public async leaveTeamGroup(teamId: string): Promise<void> {
    try {
      if (this.hubConnection?.state === signalR.HubConnectionState.Connected && this.currentTeamId) {
        await this.hubConnection.invoke('LeaveTeamGroup', this.currentTeamId);
      }
    } catch (err) {
      console.error(err);
    }
    this.currentTeamId = null;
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
