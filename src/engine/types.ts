export type RulesetId = 'STANDARD' | 'AFRICAN' | 'CUSTOM';
export type PlayMode = 'SINGLE_DEVICE' | 'LAN';
export type SeatMode = 'SINGLE_COLOR' | 'DIAGONAL_PAIRS';
export type WinMode = 'CLASSIC' | 'FULL_RANKING';
export type PlayerColor = 'RED' | 'GREEN' | 'YELLOW' | 'BLUE';
export type PlayerType = 'HUMAN' | 'AI_EASY' | 'AI_NORMAL' | 'AI_HARD';
export type PawnState = 'BASE' | 'TRACK' | 'PRISONER' | 'HOME_PATH' | 'FINISHED';

export type GameStatus =
  | 'WAITING'
  | 'INITIALIZING'
  | 'ROLL_DICE'
  | 'SELECT_PAWN'
  | 'MOVING'
  | 'RESOLVE_MOVE'
  | 'RESOLVE_TURN'
  | 'NEXT_PLAYER'
  | 'PAUSED'
  | 'GAME_OVER';

export interface RulesetConfig {
  rulesetId: RulesetId;
  maxPlayers: number;
  pawnsPerPlayer: number;
  diceFaces: number;
  exitRoll: number | null;
  safeSquaresEnabled: boolean;
  blockadesEnabled: boolean;
  blockadesBlockAlliedPassage: boolean;
  captureAction: 'RETURN_TO_BASE' | 'IMPRISON_IN_CAMP' | 'NONE';
  extraRollOnSix: boolean;
  extraRollOnCapture: boolean;
  extraRollOnFinish: boolean;
  thirdSixPenaltyEnabled: boolean;
  maxConsecutiveSixes: number;
  exactFinishRequired: boolean;
  directFinishFromLane: boolean;
  turnTimeoutSeconds: number | null;
}

export type CustomRules = Pick<RulesetConfig,
  'exitRoll' | 'safeSquaresEnabled' | 'blockadesEnabled' | 'blockadesBlockAlliedPassage' | 'captureAction' |
  'extraRollOnSix' | 'extraRollOnCapture' | 'extraRollOnFinish' | 'exactFinishRequired' | 'directFinishFromLane'
>;

export interface Pawn {
  id: string;
  ownerId: string;
  color: PlayerColor;
  state: PawnState;
  /**
   * -1: BASE or PRISONER
   * 0..50: Main track (relative to owner's startOffset)
   * 51..55: Private 5-square home path
   * 56: Center finish zone
   */
  progress: number;
  prisonCampOwnerId: string | null;
}

export interface Player {
  id: string;
  name: string;
  color: PlayerColor;
  type: PlayerType;
  hasFinished: boolean;
  forfeited: boolean;
  connected: boolean;
  pawns: Pawn[];
}

export interface Match {
  gameId: string;
  playMode: PlayMode;
  seatMode?: SeatMode;
  winMode: WinMode;
  rules: RulesetConfig;
  status: GameStatus;
  players: Player[];
  currentPlayerIndex: number;
  diceValue: number | null;
  pendingTurn?: {
    dice: number[];
    startingPawns: Pawn[];
  };
  consecutiveSixes: number;
  turnNumber: number;
  rankings: string[];
  turnDeadlineMs: number | null;
}

export type LegalAction =
  | {
      type: 'EXIT_BASE';
      pawnId: string;
      targetProgress: 0;
    }
  | {
      type: 'RELEASE_PRISONER';
      pawnId: string;
      fromCampPlayerId: string;
      targetProgress: -1;
    }
  | {
      type: 'MOVE_PAWN';
      pawnId: string;
      fromProgress: number;
      toProgress: number;
    };

export type TurnAction = LegalAction | { type: 'PASS_TURN' };

export type GameEvent =
  | {
      type: 'DICE_ROLLED';
      playerId: string;
      value: number;
      cancelledByThirdSix: boolean;
    }
  | {
      type: 'PAWN_EXITED';
      pawnId: string;
      boardIndex: number;
    }
  | {
      type: 'PAWN_RELEASED';
      pawnId: string;
      fromCampPlayerId: string;
    }
  | {
      type: 'PAWN_MOVED';
      pawnId: string;
      fromProgress: number;
      toProgress: number;
    }
  | {
      type: 'PAWN_CAPTURED';
      captorPawnId: string;
      capturedPawnId: string;
      outcome: 'BASE' | 'PRISON';
      prisonCampOwnerId: string | null;
    }
  | {
      type: 'BLOCKADE_FORMED';
      color: PlayerColor;
      boardIndex: number;
    }
  | {
      type: 'BLOCKADE_DISSOLVED';
      color: PlayerColor;
      boardIndex: number;
    }
  | {
      type: 'PAWN_FINISHED';
      pawnId: string;
    }
  | {
      type: 'EXTRA_ROLL_GRANTED';
      playerId: string;
      reason: 'SIX' | 'CAPTURE' | 'FINISH';
    }
  | {
      type: 'TURN_CANCELLED';
    }
  | {
      type: 'TURN_ENDED';
      nextPlayerId: string;
    }
  | {
      type: 'PLAYER_FORFEITED';
      playerId: string;
    }
  | {
      type: 'MATCH_WON';
      winnerId: string;
      rankings: string[];
    };

export interface PlayerSetup {
  id?: string;
  name: string;
  color: PlayerColor;
  type: PlayerType;
}

export interface CreateMatchParams {
  gameId?: string;
  playMode: PlayMode;
  seatMode?: SeatMode;
  rulesetId: RulesetId;
  winMode?: WinMode;
  turnTimeoutSeconds?: number | null;
  thirdSixPenaltyEnabled?: boolean;
  customRules?: Partial<CustomRules>;
  players: PlayerSetup[];
  startingPlayerIndex?: number;
}

export interface LobbyPlayer {
  id: string;
  name: string;
  color: PlayerColor;
  isHost: boolean;
  connected: boolean;
}

export interface LANLobby {
  lobbyId: string;
  roomCode: string;
  hostName: string;
  hostAddress: string;
  rulesetId: RulesetId;
  seatMode?: SeatMode;
  winMode: WinMode;
  turnTimeoutSeconds: number;
  thirdSixPenaltyEnabled: boolean;
  customRules?: Partial<CustomRules>;
  players: LobbyPlayer[];
  started: boolean;
}
