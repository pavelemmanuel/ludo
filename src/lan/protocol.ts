import {
  GameEvent,
  LANLobby,
  LegalAction,
  Match,
  PlayerColor,
} from '../engine/types';

export type ClientToHostMessage =
  | {
      type: 'JOIN_LOBBY';
      roomCode: string;
      clientId: string;
      playerName: string;
      preferredColor?: PlayerColor;
    }
  | {
      type: 'RECONNECT';
      roomCode: string;
      clientId: string;
      playerId: string;
      lastTurnNumber: number;
    }
  | {
      type: 'ROLL_INTENT';
      roomCode: string;
      playerId: string;
    }
  | {
      type: 'ACTION_INTENT';
      roomCode: string;
      playerId: string;
      action: LegalAction;
    }
  | {
      type: 'FORFEIT_INTENT';
      roomCode: string;
      playerId: string;
    }
  | {
      type: 'PONG';
      roomCode: string;
      playerId: string;
      timestamp: number;
    };

export type HostToClientMessage =
  | {
      type: 'LOBBY_STATE';
      roomCode: string;
      lobby: LANLobby;
    }
  | {
      type: 'MATCH_STATE';
      roomCode: string;
      match: Match;
      events: GameEvent[];
    }
  | {
      type: 'ACTION_REJECTED';
      roomCode: string;
      targetPlayerId: string;
      reason: string;
    }
  | {
      type: 'PLAYER_DISCONNECTED';
      roomCode: string;
      playerId: string;
      graceEndsAtMs: number;
    }
  | {
      type: 'PLAYER_FORFEITED';
      roomCode: string;
      playerId: string;
      match: Match;
    }
  | {
      type: 'HOST_CLOSED';
      roomCode: string;
      reason: string;
    }
  | {
      type: 'PING';
      roomCode: string;
      timestamp: number;
    };

export type LanWireMessage = ClientToHostMessage | HostToClientMessage;

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function isValidWireMessage(raw: unknown): raw is LanWireMessage {
  if (!raw || typeof raw !== 'object') return false;
  const msg = raw as Record<string, unknown>;
  return typeof msg.type === 'string' && typeof msg.roomCode === 'string';
}
