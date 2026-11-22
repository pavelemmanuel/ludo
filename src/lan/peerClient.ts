import { LegalAction, PlayerColor } from '../engine/types';
import { DEFAULT_LAN_PORT } from './discovery';
import { HostServer } from './hostServer';
import {
  ClientToHostMessage,
  HostToClientMessage,
  isValidWireMessage,
} from './protocol';

export class PeerClient {
  public readonly clientId: string;
  private roomCode: string;
  private channel: BroadcastChannel | null = null;
  private ws: WebSocket | null = null;
  private directHost: HostServer | null = null;
  private unsubDirectHost: (() => void) | null = null;
  private listeners: Set<(msg: HostToClientMessage) => void> = new Set();

  constructor(params: {
    clientId?: string;
    roomCode: string;
    hostAddress?: string;
    directHost?: HostServer;
  }) {
    this.clientId =
      params.clientId || `peer_${Math.random().toString(36).slice(2, 8)}`;
    this.roomCode = params.roomCode.trim().toUpperCase();

    if (params.directHost) {
      this.directHost = params.directHost;
      this.unsubDirectHost = this.directHost.onMessage((msg) => {
        if (msg.roomCode === this.roomCode) {
          this.emit(msg);
        }
      });
    }

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(`ludo_room_${this.roomCode}`);
        this.channel.onmessage = (ev) => {
          if (isValidWireMessage(ev.data)) {
            this.emit(ev.data as HostToClientMessage);
          }
        };
      } catch {
        // Ignore
      }
    }

    if (typeof WebSocket !== 'undefined' && !params.directHost) {
      const cleanHost = (params.hostAddress || `127.0.0.1:${DEFAULT_LAN_PORT}`).trim();
      const wsUrl = cleanHost.startsWith('ws://')
        ? cleanHost
        : cleanHost.includes(':')
          ? `ws://${cleanHost}`
          : `ws://${cleanHost}:${DEFAULT_LAN_PORT}`;
      try {
        const socket = new WebSocket(wsUrl);
        socket.onopen = () => {
          this.ws = socket;
        };
        socket.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(String(ev.data));
            if (isValidWireMessage(parsed) && parsed.roomCode === this.roomCode) {
              this.emit(parsed as HostToClientMessage);
            }
          } catch {
            // Ignore
          }
        };
        socket.onerror = () => {
          // Silent fallback
        };
      } catch {
        // Silent fallback
      }
    }
  }

  public onMessage(listener: (msg: HostToClientMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public joinLobby(playerName: string, preferredColor?: PlayerColor): void {
    this.send({
      type: 'JOIN_LOBBY',
      roomCode: this.roomCode,
      clientId: this.clientId,
      playerName,
      preferredColor,
    });
  }

  public reconnect(lastTurnNumber = 0): void {
    this.send({
      type: 'RECONNECT',
      roomCode: this.roomCode,
      clientId: this.clientId,
      playerId: this.clientId,
      lastTurnNumber,
    });
  }

  public sendRollIntent(): void {
    this.send({
      type: 'ROLL_INTENT',
      roomCode: this.roomCode,
      playerId: this.clientId,
    });
  }

  public sendActionIntent(action: LegalAction): void {
    this.send({
      type: 'ACTION_INTENT',
      roomCode: this.roomCode,
      playerId: this.clientId,
      action,
    });
  }

  public sendForfeitIntent(): void {
    this.send({
      type: 'FORFEIT_INTENT',
      roomCode: this.roomCode,
      playerId: this.clientId,
    });
  }

  public disconnect(): void {
    if (this.unsubDirectHost) {
      this.unsubDirectHost();
      this.unsubDirectHost = null;
    }
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // Ignore
      }
      this.channel = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }
  }

  private send(msg: ClientToHostMessage): void {
    if (this.directHost) {
      this.directHost.handleClientMessage(msg);
      return;
    }
    if (this.channel) {
      try {
        this.channel.postMessage(msg);
      } catch {
        // Ignore
      }
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(msg));
      } catch {
        // Ignore
      }
    }
  }

  private emit(msg: HostToClientMessage): void {
    for (const listener of this.listeners) {
      listener(msg);
    }
  }
}
