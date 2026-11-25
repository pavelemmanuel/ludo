import { CustomRules, Pawn, Player, PlayerColor, RulesetConfig, RulesetId, SeatMode } from './types';

export const RULESET_IDS = ['STANDARD', 'AFRICAN', 'CUSTOM'] as const;

export function normalizeRulesetId(id: RulesetId | 'CUSTOM_PRISON'): RulesetId {
  return id === 'CUSTOM_PRISON' ? 'AFRICAN' : id;
}

export const PLAYER_COLORS: PlayerColor[] = ['RED', 'GREEN', 'YELLOW', 'BLUE'];

export const OPPOSITE_PLAYER_COLOR: Record<PlayerColor, PlayerColor> = {
  RED: 'YELLOW',
  GREEN: 'BLUE',
  YELLOW: 'RED',
  BLUE: 'GREEN',
};

export const DIAGONAL_PAIR_LEADS = ['RED', 'GREEN'] as const;

export function getPlayerColors(color: PlayerColor, seatMode?: SeatMode): PlayerColor[] {
  return seatMode === 'DIAGONAL_PAIRS' ? [color, OPPOSITE_PLAYER_COLOR[color]] : [color];
}

export function getPawnBaseCoordinate(owner: Player, pawn: Pawn): [number, number] {
  const slot = owner.pawns.filter((candidate) => candidate.color === pawn.color)
    .findIndex((candidate) => candidate.id === pawn.id);
  return BASE_SLOT_COORDS[pawn.color][slot];
}

export const COLOR_START_OFFSETS: Record<PlayerColor, number> = {
  RED: 0,
  GREEN: 13,
  YELLOW: 26,
  BLUE: 39,
};

export const START_SQUARE_INDICES: ReadonlySet<number> = new Set([0, 13, 26, 39]);
export const STAR_SQUARE_INDICES: ReadonlySet<number> = new Set([8, 21, 34, 47]);
export const STANDARD_SAFE_SQUARE_INDICES: ReadonlySet<number> = new Set([
  0, 8, 13, 21, 26, 34, 39, 47,
]);

export const MAIN_TRACK_LENGTH = 52;
// A pawn turns at the midpoint of its own arm and skips the next outer square.
export const HOME_PATH_START_PROGRESS = MAIN_TRACK_LENGTH - 1;
export const HOME_PATH_END_PROGRESS = HOME_PATH_START_PROGRESS + 4;
export const FINISHED_PROGRESS = HOME_PATH_END_PROGRESS + 1;

export const DEFAULT_CUSTOM_RULES: CustomRules = {
  exitRoll: 6,
  safeSquaresEnabled: true,
  blockadesEnabled: false,
  blockadesBlockAlliedPassage: false,
  captureAction: 'RETURN_TO_BASE',
  extraRollOnSix: true,
  extraRollOnCapture: true,
  extraRollOnFinish: true,
  exactFinishRequired: true,
  directFinishFromLane: false,
};

export const STANDARD_RULESET: RulesetConfig = {
  ...DEFAULT_CUSTOM_RULES,
  rulesetId: 'STANDARD',
  maxPlayers: 4,
  pawnsPerPlayer: 4,
  diceFaces: 6,
  thirdSixPenaltyEnabled: false,
  maxConsecutiveSixes: 3,
  turnTimeoutSeconds: null,
};

export const AFRICAN_RULESET: RulesetConfig = {
  ...STANDARD_RULESET,
  rulesetId: 'AFRICAN',
  safeSquaresEnabled: false,
  blockadesEnabled: true,
  blockadesBlockAlliedPassage: true,
  captureAction: 'IMPRISON_IN_CAMP',
  extraRollOnCapture: false,
  extraRollOnFinish: false,
  directFinishFromLane: true,
};

export function getRulesetConfig(
  rulesetId: RulesetId,
  turnTimeoutSeconds?: number | null,
  thirdSixPenaltyEnabled?: boolean,
  customRules?: Partial<CustomRules>,
): RulesetConfig {
  const base =
    rulesetId === 'AFRICAN' ? AFRICAN_RULESET : STANDARD_RULESET;
  return {
    ...base,
    ...(rulesetId === 'CUSTOM' ? customRules : undefined),
    rulesetId,
    thirdSixPenaltyEnabled: thirdSixPenaltyEnabled ?? base.thirdSixPenaltyEnabled,
    turnTimeoutSeconds:
      turnTimeoutSeconds !== undefined ? turnTimeoutSeconds : base.turnTimeoutSeconds,
  };
}

export function getBoardIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress >= HOME_PATH_START_PROGRESS) {
    return null;
  }
  return (COLOR_START_OFFSETS[color] + progress) % MAIN_TRACK_LENGTH;
}

export function isProtectedSquare(
  boardIndex: number,
  rules: RulesetConfig
): boolean {
  if (!rules.safeSquaresEnabled) {
    return false;
  }
  return STANDARD_SAFE_SQUARE_INDICES.has(boardIndex);
}

/**
 * 15x15 Grid Coordinates [row, col] for each of the 52 clockwise main-track squares (0..51).
 */
export const MAIN_TRACK_COORDS: ReadonlyArray<[number, number]> = [
  // Left arm top row (RED start at index 0)
  [6, 1], // 0 - RED START
  [6, 2], // 1
  [6, 3], // 2
  [6, 4], // 3
  [6, 5], // 4
  // Top arm left col going up
  [5, 6], // 5
  [4, 6], // 6
  [3, 6], // 7
  [2, 6], // 8 - STAR
  [1, 6], // 9
  [0, 6], // 10
  // Top arm turn
  [0, 7], // 11
  [0, 8], // 12
  // Top arm right col going down (GREEN start at index 13)
  [1, 8], // 13 - GREEN START
  [2, 8], // 14
  [3, 8], // 15
  [4, 8], // 16
  [5, 8], // 17
  // Right arm top row going right
  [6, 9], // 18
  [6, 10], // 19
  [6, 11], // 20
  [6, 12], // 21 - STAR
  [6, 13], // 22
  [6, 14], // 23
  // Right arm turn
  [7, 14], // 24
  [8, 14], // 25
  // Right arm bottom row going left (YELLOW start at index 26)
  [8, 13], // 26 - YELLOW START
  [8, 12], // 27
  [8, 11], // 28
  [8, 10], // 29
  [8, 9], // 30
  // Bottom arm right col going down
  [9, 8], // 31
  [10, 8], // 32
  [11, 8], // 33
  [12, 8], // 34 - STAR
  [13, 8], // 35
  [14, 8], // 36
  // Bottom arm turn
  [14, 7], // 37
  [14, 6], // 38
  // Bottom arm left col going up (BLUE start at index 39)
  [13, 6], // 39 - BLUE START
  [12, 6], // 40
  [11, 6], // 41
  [10, 6], // 42
  [9, 6], // 43
  // Left arm bottom row going left
  [8, 5], // 44
  [8, 4], // 45
  [8, 3], // 46
  [8, 2], // 47 - STAR
  [8, 1], // 48
  [8, 0], // 49
  // Left arm turn
  [7, 0], // 50
  [6, 0], // 51
];

/**
 * 15x15 Grid Coordinates [row, col] for each color's 5-square home path.
 */
export const HOME_PATH_COORDS: Record<PlayerColor, ReadonlyArray<[number, number]>> = {
  RED: [
    [7, 1],
    [7, 2],
    [7, 3],
    [7, 4],
    [7, 5],
  ],
  GREEN: [
    [1, 7],
    [2, 7],
    [3, 7],
    [4, 7],
    [5, 7],
  ],
  YELLOW: [
    [7, 13],
    [7, 12],
    [7, 11],
    [7, 10],
    [7, 9],
  ],
  BLUE: [
    [13, 7],
    [12, 7],
    [11, 7],
    [10, 7],
    [9, 7],
  ],
};

/**
 * Fractional [row, col] positions inside the 15x15 grid for Base slots (4 per color).
 */
export const BASE_SLOT_COORDS: Record<PlayerColor, ReadonlyArray<[number, number]>> = {
  RED: [
    [1.6, 1.6],
    [1.6, 3.6],
    [3.2, 1.6],
    [3.2, 3.6],
  ],
  GREEN: [
    [1.6, 10.6],
    [1.6, 12.6],
    [3.2, 10.6],
    [3.2, 12.6],
  ],
  YELLOW: [
    [10.6, 10.6],
    [10.6, 12.6],
    [12.2, 10.6],
    [12.2, 12.6],
  ],
  BLUE: [
    [10.6, 1.6],
    [10.6, 3.6],
    [12.2, 1.6],
    [12.2, 3.6],
  ],
};

/**
 * Center finish coordinates [row, col] for finished pawns of each color.
 */
export const FINISH_GOAL_COORDS: Record<PlayerColor, [number, number]> = {
  RED: [7, 6.35],
  GREEN: [6.35, 7],
  YELLOW: [7, 7.65],
  BLUE: [7.65, 7],
};

export function getPawnPathCoordinate(color: PlayerColor, progress: number): [number, number] {
  const trackIndex = getBoardIndex(color, progress);
  if (trackIndex !== null) return MAIN_TRACK_COORDS[trackIndex];
  if (progress === FINISHED_PROGRESS) return FINISH_GOAL_COORDS[color];
  return HOME_PATH_COORDS[color][progress - HOME_PATH_START_PROGRESS];
}
