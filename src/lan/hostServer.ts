import { createMatch } from '../engine/moves';
import { DIAGONAL_PAIR_LEADS, OPPOSITE_PLAYER_COLOR, PLAYER_COLORS } from '../engine/rulesets';
import {
  executeAction,
  forfeitPlayer,
  handleTurnTimeout,
  rollWithForcedMove,
} from '../engine/turn';
import {
  CustomRules,
  GameEvent,
  LANLobby,
  Match,
  RulesetId,
  SeatMode,
  WinMode,
} from '../engine/types';
import { getLocalHostAddress, sharedDiscovery } from './discovery';
import {
  ClientToHostMessage,
  generateRoomCode,
  HostToClientMessage,
  isValidWireMessage,
} from './protocol';

export interface LanTransportAdapter {
  send: (msg: HostToClientMessage) => void;
  close?: () => void;
}

export class HostServer {
  private lobby: LANLobby;
  private match: Match | null = null;
  private channel: BroadcastChannel | null = null;
  private ws: WebSocket | null = null;
  private listeners: Set<(msg: HostToClientMessage) => void> = new Set();
  private disconnectTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private gracePeriodMs: number;
  private rng?: () => number;

  constructor(params: {
    hostName: string;
    rulesetId: RulesetId;
    seatMode?: SeatMode;
    winMode?: WinMode;
    turnTimeoutSeconds?: number;
    thirdSixPenaltyEnabled?: boolean;
    customRules?: Partial<CustomRules>;
    roomCode?: string;
    gracePeriodMs?: number;
    rng?: () => number;
  }) {
    const roomCode = (params.roomCode || generateRoomCode()).toUpperCase();
    this.gracePeriodMs = params.gracePeriodMs ?? 15_000;
    this.rng = params.rng;
    this.lobby = {
      lobbyId: `lobby_${Date.now()}`,
      roomCode,
      hostName: params.hostName.trim() || 'Host',
      hostAddress: getLocalHostAddress(),
      rulesetId: params.rulesetId,
      seatMode: params.seatMode,
      winMode: params.winMode || 'CLASSIC',
      turnTimeoutSeconds: params.turnTimeoutSeconds ?? 30,
      thirdSixPenaltyEnabled: params.thirdSixPenaltyEnabled ?? false,
      customRules: params.customRules && { ...params.customRules },
      players: [
        {
          id: 'player_host',
          name: params.hostName.trim() || 'Host',
          color: 'RED',
          isHost: true,
          connected: true,
        },
      ],
      started: false,
    };

    this.setupTransports();
    sharedDiscovery.advertiseLobby(this.lobby);
  }

  public getLobby(): LANLobby {
    return this.lobby;
  }

  public getMatch(): Match | null {
    return this.match;
  }

  public onMessage(listener: (msg: HostToClientMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public updateLobbySettings(settings: {
    rulesetId?: RulesetId;
    winMode?: WinMode;
    turnTimeoutSeconds?: number;
    thirdSixPenaltyEnabled?: boolean;
    customRules?: Partial<CustomRules>;
  }): void {
    if (this.lobby.started) return;
    if (settings.rulesetId) this.lobby.rulesetId = settings.rulesetId;
    if (settings.winMode) this.lobby.winMode = settings.winMode;
    if (settings.thirdSixPenaltyEnabled !== undefined) {
      this.lobby.thirdSixPenaltyEnabled = settings.thirdSixPenaltyEnabled;
    }
    if (settings.turnTimeoutSeconds !== undefined) {
      this.lobby.turnTimeoutSeconds = settings.turnTimeoutSeconds;
    }
    if (settings.customRules) {
      this.lobby.customRules = { ...this.lobby.customRules, ...settings.customRules };
    }
    sharedDiscovery.advertiseLobby(this.lobby);
    this.broadcast({
      type: 'LOBBY_STATE',
      roomCode: this.lobby.roomCode,
      lobby: this.lobby,
    });
  }

  public startMatch(): Match {
    if (this.lobby.players.length < 2) {
      throw new Error('At least 2 players are required to start a LAN match.');
    }
    if (this.lobby.players.length === 2 && this.lobby.seatMode !== 'DIAGONAL_PAIRS') {
      const [host, guest] = this.lobby.players;
      guest.color = OPPOSITE_PLAYER_COLOR[host.color];
    }
    this.lobby.started = true;
    sharedDiscovery.removeLobby(this.lobby.roomCode);

    this.match = createMatch({
      playMode: 'LAN',
      seatMode: this.lobby.seatMode,
      rulesetId: this.lobby.rulesetId,
      winMode: this.lobby.winMode,
      thirdSixPenaltyEnabled: this.lobby.thirdSixPenaltyEnabled,
      customRules: this.lobby.customRules,
      turnTimeoutSeconds:
        this.lobby.turnTimeoutSeconds > 0 ? this.lobby.turnTimeoutSeconds : null,
      startingPlayerIndex: 0,
      players: this.lobby.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        type: 'HUMAN',
      })),
    });

    this.broadcast({
      type: 'MATCH_STATE',
      roomCode: this.lobby.roomCode,
      match: this.match,
      events: [],
    });
    return this.match;
  }

  /**
   * Processes an incoming client intent deterministically and broadcasts authoritative results.
   */
  public handleClientMessage(msg: ClientToHostMessage): void {
    if (msg.roomCode.toUpperCase() !== this.lobby.roomCode) return;

    if (msg.type === 'JOIN_LOBBY') {
      if (this.lobby.started) {
        this.broadcast({
          type: 'ACTION_REJECTED',
          roomCode: this.lobby.roomCode,
          targetPlayerId: msg.clientId,
          reason: 'Match has already started.',
        });
        return;
      }
      const existing = this.lobby.players.find((p) => p.id === msg.clientId);
      if (existing) {
        existing.connected = true;
        existing.name = msg.playerName.trim() || existing.name;
      } else {
        const diagonalPairs = this.lobby.seatMode === 'DIAGONAL_PAIRS';
        const limit = diagonalPairs ? DIAGONAL_PAIR_LEADS.length : 4;
        if (this.lobby.players.length >= limit) {
          this.broadcast({
            type: 'ACTION_REJECTED',
            roomCode: this.lobby.roomCode,
            targetPlayerId: msg.clientId,
            reason: `Lobby is full (${limit}/${limit} players).`,
          });
          return;
        }
        const usedColors = new Set(this.lobby.players.map((p) => p.color));
        const defaultColor = this.lobby.players.length === 1
          ? OPPOSITE_PLAYER_COLOR[this.lobby.players[0].color]
          : PLAYER_COLORS.find((color) => !usedColors.has(color))!;
        const availableColor = diagonalPairs ? DIAGONAL_PAIR_LEADS[this.lobby.players.length]
          : msg.preferredColor && !usedColors.has(msg.preferredColor) ? msg.preferredColor : defaultColor;
        this.lobby.players.push({
          id: msg.clientId,
          name: msg.playerName.trim() || `Player ${this.lobby.players.length + 1}`,
          color: availableColor,
          isHost: false,
          connected: true,
        });
      }
      sharedDiscovery.advertiseLobby(this.lobby);
      this.broadcast({
        type: 'LOBBY_STATE',
        roomCode: this.lobby.roomCode,
        lobby: this.lobby,
      });
      return;
    }

    if (msg.type === 'RECONNECT') {
      const timer = this.disconnectTimers.get(msg.playerId);
      if (timer) {
        clearTimeout(timer);
        this.disconnectTimers.delete(msg.playerId);
      }
      if (this.match) {
        const player = this.match.players.find((p) => p.id === msg.playerId);
        if (player && !player.forfeited) {
          player.connected = true;
          this.broadcast({
            type: 'MATCH_STATE',
            roomCode: this.lobby.roomCode,
            match: this.match,
            events: [],
          });
        }
      }
      return;
    }

    if (!this.match) return;

    if (msg.type === 'ROLL_INTENT') {
      try {
        const updates = rollWithForcedMove(this.match, msg.playerId, this.rng);
        this.match = updates[updates.length - 1].match;
        for (const update of updates) {
          this.broadcast({ type: 'MATCH_STATE', roomCode: this.lobby.roomCode, ...update });
        }
      } catch (err) {
        this.broadcast({
          type: 'ACTION_REJECTED',
          roomCode: this.lobby.roomCode,
          targetPlayerId: msg.playerId,
          reason: err instanceof Error ? err.message : 'Invalid roll intent',
        });
      }
      return;
    }

    if (msg.type === 'ACTION_INTENT') {
      try {
        const res = executeAction(this.match, msg.playerId, msg.action);
        this.match = res.match;
        this.broadcast({
          type: 'MATCH_STATE',
          roomCode: this.lobby.roomCode,
          match: this.match,
          events: res.events,
        });
      } catch (err) {
        this.broadcast({
          type: 'ACTION_REJECTED',
          roomCode: this.lobby.roomCode,
          targetPlayerId: msg.playerId,
          reason: err instanceof Error ? err.message : 'Illegal action intent',
        });
      }
      return;
    }

    if (msg.type === 'FORFEIT_INTENT') {
      const res = forfeitPlayer(this.match, msg.playerId);
      this.match = res.match;
      this.broadcast({
        type: 'PLAYER_FORFEITED',
        roomCode: this.lobby.roomCode,
        playerId: msg.playerId,
        match: this.match,
      });
    }
  }

  /**
   * Simulates or handles a peer disconnect with a configurable grace period before forfeit.
   */
  public notifyPeerDisconnected(playerId: string): void {
    if (!this.match) return;
    const player = this.match.players.find((p) => p.id === playerId);
    if (!player || player.forfeited) return;

    player.connected = false;
    const graceEndsAtMs = Date.now() + this.gracePeriodMs;
    this.broadcast({
      type: 'PLAYER_DISCONNECTED',
      roomCode: this.lobby.roomCode,
      playerId,
      graceEndsAtMs,
    });

    const existingTimer = this.disconnectTimers.get(playerId);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(() => {
      this.disconnectTimers.delete(playerId);
      if (!this.match) return;
      const p = this.match.players.find((pl) => pl.id === playerId);
      if (p && !p.connected && !p.forfeited) {
        const res = forfeitPlayer(this.match, playerId);
        this.match = res.match;
        this.broadcast({
          type: 'PLAYER_FORFEITED',
          roomCode: this.lobby.roomCode,
          playerId,
          match: this.match,
        });
      }
    }, this.gracePeriodMs);

    this.disconnectTimers.set(playerId, timer);
  }

  public triggerTurnTimeout(expectedDeadline: number): void {
    if (this.match?.turnDeadlineMs !== expectedDeadline || Date.now() < expectedDeadline) return;
    const res = handleTurnTimeout(this.match);
    this.match = res.match;
    this.broadcast({
      type: 'MATCH_STATE',
      roomCode: this.lobby.roomCode,
      match: this.match,
      events: res.events,
    });
  }

  public close(reason = 'Host closed the lobby'): void {
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
    sharedDiscovery.removeLobby(this.lobby.roomCode);
    this.broadcast({
      type: 'HOST_CLOSED',
      roomCode: this.lobby.roomCode,
      reason,
    });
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

  private setupTransports(): void {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(`ludo_room_${this.lobby.roomCode}`);
        this.channel.onmessage = (ev) => {
          if (isValidWireMessage(ev.data)) {
            this.handleClientMessage(ev.data as ClientToHostMessage);
          }
        };
      } catch {
        // Ignore
      }
    }

    if (typeof WebSocket !== 'undefined') {
      try {
        const wsUrl = `ws://${this.lobby.hostAddress}`;
        const socket = new WebSocket(wsUrl);
        socket.onopen = () => {
          this.ws = socket;
          this.broadcast({
            type: 'LOBBY_STATE',
            roomCode: this.lobby.roomCode,
            lobby: this.lobby,
          });
        };
        socket.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(String(ev.data));
            if (isValidWireMessage(parsed)) {
              this.handleClientMessage(parsed as ClientToHostMessage);
            }
          } catch {
            // Ignore
          }
        };
        socket.onerror = () => {
          // Silent fallback if no external relay is running
        };
      } catch {
        // Silent fallback
      }
    }
  }

  private broadcast(msg: HostToClientMessage): void {
    for (const listener of this.listeners) {
      listener(msg);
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
}
