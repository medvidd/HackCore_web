import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SignalrService {
  private hubConnection: signalR.HubConnection | undefined;

  public hackathonUpdated$ = new Subject<string>();
  public hackathonDeleted$ = new Subject<string>();
  // ✅ FIX: нова подія — юзера видалили з хакатону
  public userRemovedFromHackathon$ = new Subject<{ hackathonId: string; userId: string }>();

  public startConnection() {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected ||
      this.hubConnection?.state === signalR.HubConnectionState.Connecting) {
      return;
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5214/hackathonHub')
      .withAutomaticReconnect()
      .build();

    this.hubConnection
      .start()
      .then(() => console.log('SignalR Connection Started!'))
      .catch(err => console.log('Error while starting connection: ' + err));

    this.hubConnection.on('HackathonUpdated', (hackathonId: string) => {
      this.hackathonUpdated$.next(hackathonId);
    });

    this.hubConnection.on('HackathonDeleted', (hackathonId: string) => {
      this.hackathonDeleted$.next(hackathonId);
    });

    // ✅ FIX: слухаємо нову подію кіку
    this.hubConnection.on('UserRemovedFromHackathon', (hackathonId: string, userId: string) => {
      this.userRemovedFromHackathon$.next({ hackathonId, userId });
    });
  }

  public stopConnection() {
    if (this.hubConnection) {
      this.hubConnection.stop();
    }
  }
}
