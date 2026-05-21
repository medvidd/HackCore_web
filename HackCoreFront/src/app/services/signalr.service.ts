import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SignalrService {
  private hubConnection: signalR.HubConnection | undefined;

  // Створюємо "події", на які компоненти зможуть підписуватись
  public hackathonUpdated$ = new Subject<string>();
  public hackathonDeleted$ = new Subject<string>();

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

    // Слухаємо повідомлення від сервера
    this.hubConnection.on('HackathonUpdated', (hackathonId: string) => {
      this.hackathonUpdated$.next(hackathonId);
    });

    this.hubConnection.on('HackathonDeleted', (hackathonId: string) => {
      this.hackathonDeleted$.next(hackathonId);
    });
  }

  public stopConnection() {
    if (this.hubConnection) {
      this.hubConnection.stop();
    }
  }
}
