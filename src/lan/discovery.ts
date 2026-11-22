import { LANLobby } from '../engine/types';

declare global {
  interface Window {
    LudoNative?: {
      getLocalIp?: () => string;
      setMatchActive?: (active: boolean) => void;
    };
  }
}

export const DEFAULT_LAN_PORT = 4568;

export function getLocalHostAddress(): string {
  if (typeof window !== 'undefined' && window.LudoNative?.getLocalIp) {
    try {
      const ip = window.LudoNative.getLocalIp();
      if (ip && ip !== '0.0.0.0') {
        return `${ip}:${DEFAULT_LAN_PORT}`;
      }
    } catch {
      // Fallback below
    }
  }
  if (
    typeof window !== 'undefined' &&
    window.location?.hostname &&
    !window.location.hostname.includes('appassets')
  ) {
    return `${window.location.hostname}:${DEFAULT_LAN_PORT}`;
  }
  return `127.0.0.1:${DEFAULT_LAN_PORT}`;
}

export class LanDiscoveryService {
  private channel: BroadcastChannel | null = null;
  private lobbies: Map<string, { lobby: LANLobby; updatedAt: number }> = new Map();
  private listeners: Set<(lobbies: LANLobby[]) => void> = new Set();

  public startBrowsing(onUpdate: (lobbies: LANLobby[]) => void): () => void {
    this.listeners.add(onUpdate);
    this.ensureChannel();
    this.emit();
    return () => {
      this.listeners.delete(onUpdate);
    };
  }

  public advertiseLobby(lobby: LANLobby): void {
    this.ensureChannel();
    this.lobbies.set(lobby.roomCode, { lobby, updatedAt: Date.now() });
    if (this.channel) {
      try {
        this.channel.postMessage({ type: 'LOBBY_BEACON', lobby });
      } catch {
        // Ignore on runtimes without BroadcastChannel
      }
    }
    this.emit();
  }

  public removeLobby(roomCode: string): void {
    this.lobbies.delete(roomCode);
    if (this.channel) {
      try {
        this.channel.postMessage({ type: 'LOBBY_REMOVED', roomCode });
      } catch {
        // Ignore
      }
    }
    this.emit();
  }

  private ensureChannel(): void {
    if (this.channel || typeof BroadcastChannel === 'undefined') return;
    try {
      this.channel = new BroadcastChannel('ludo_lan_discovery_v1');
      this.channel.onmessage = (ev) => {
        const data = ev.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'LOBBY_BEACON' && data.lobby?.roomCode) {
          this.lobbies.set(data.lobby.roomCode, {
            lobby: data.lobby as LANLobby,
            updatedAt: Date.now(),
          });
          this.emit();
        } else if (data.type === 'LOBBY_REMOVED' && data.roomCode) {
          this.lobbies.delete(data.roomCode);
          this.emit();
        }
      };
    } catch {
      // Ignore
    }
  }

  private emit(): void {
    const now = Date.now();
    const active: LANLobby[] = [];
    for (const [code, entry] of this.lobbies.entries()) {
      if (now - entry.updatedAt > 60_000) {
        this.lobbies.delete(code);
      } else if (!entry.lobby.started) {
        active.push(entry.lobby);
      }
    }
    for (const listener of this.listeners) {
      listener(active);
    }
  }
}

export const sharedDiscovery = new LanDiscoveryService();
