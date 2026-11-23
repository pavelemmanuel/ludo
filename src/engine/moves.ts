import {
  COLOR_START_OFFSETS,
  FINISHED_PROGRESS,
  getBoardIndex,
  getRulesetConfig,
  HOME_PATH_START_PROGRESS,
} from './rulesets';
import {
  CreateMatchParams,
  LegalAction,
  Match,
  Pawn,
  Player,
  PlayerColor,
} from './types';

export function cloneMatch(match: Match): Match {
  return JSON.parse(JSON.stringify(match)) as Match;
}

export function createMatch(params: CreateMatchParams): Match {
  if (params.players.length < 2 || params.players.length > 4) {
    throw new Error('A Ludo match requires between 2 and 4 players.');
  }
  const seenColors = new Set<PlayerColor>();
  for (const p of params.players) {
    if (seenColors.has(p.color)) {
      throw new Error(`Duplicate player color: ${p.color}`);
    }
    seenColors.add(p.color);
  }
  if (
    params.playMode === 'SINGLE_DEVICE' &&
    !params.players.some((p) => p.type === 'HUMAN')
  ) {
    throw new Error('Single-Device mode requires at least one human player.');
  }

  const defaultTimeout =
    params.turnTimeoutSeconds !== undefined
      ? params.turnTimeoutSeconds
      : params.playMode === 'LAN'
        ? 30
        : null;
  const rules = getRulesetConfig(
    params.rulesetId,
    defaultTimeout,
    params.thirdSixPenaltyEnabled,
    params.customRules,
  );

  const players: Player[] = params.players.map((setup, idx) => {
    const playerId = setup.id || `player_${idx + 1}_${setup.color.toLowerCase()}`;
    const pawns: Pawn[] = Array.from({ length: rules.pawnsPerPlayer }, (_, pIdx) => ({
      id: `${setup.color.toLowerCase()}_${pIdx + 1}`,
      ownerId: playerId,
      color: setup.color,
      state: 'BASE',
      progress: -1,
      prisonCampOwnerId: null,
    }));
    return {
      id: playerId,
      name: setup.name.trim() || `Player ${idx + 1}`,
      color: setup.color,
      type: setup.type,
      hasFinished: false,
      forfeited: false,
      connected: true,
      pawns,
    };
  });

  const startIndex =
    params.startingPlayerIndex !== undefined
      ? params.startingPlayerIndex % players.length
      : Math.floor(Math.random() * players.length);

  return {
    gameId: params.gameId || `match_${Date.now()}`,
    playMode: params.playMode,
    winMode: params.winMode || 'CLASSIC',
    rules,
    status: 'ROLL_DICE',
    players,
    currentPlayerIndex: startIndex,
    diceValue: null,
    consecutiveSixes: 0,
    turnNumber: 1,
    rankings: [],
    turnDeadlineMs:
      rules.turnTimeoutSeconds !== null
        ? Date.now() + rules.turnTimeoutSeconds * 1000
        : null,
  };
}

/**
 * Returns all active (non-forfeited) pawns currently occupying a main-track boardIndex (0..51).
 */
export function getPawnsAtBoardIndex(match: Match, boardIndex: number): Pawn[] {
  const result: Pawn[] = [];
  for (const player of match.players) {
    if (player.forfeited) continue;
    for (const pawn of player.pawns) {
      if (pawn.state === 'TRACK') {
        const idx = getBoardIndex(pawn.color, pawn.progress);
        if (idx === boardIndex) {
          result.push(pawn);
        }
      }
    }
  }
  return result;
}

/**
 * Checks if a main-track square has an enemy blockade (2+ allied pawns of a different color).
 */
export function hasEnemyBlockadeAt(
  match: Match,
  boardIndex: number,
  moverColor: PlayerColor
): boolean {
  if (!match.rules.blockadesEnabled) {
    return false;
  }
  const occupants = getPawnsAtBoardIndex(match, boardIndex);
  const countsByColor = new Map<PlayerColor, number>();
  for (const p of occupants) {
    if (p.color !== moverColor) {
      countsByColor.set(p.color, (countsByColor.get(p.color) || 0) + 1);
    }
  }
  for (const count of countsByColor.values()) {
    if (count >= 2) {
      return true;
    }
  }
  return false;
}

/**
 * Checks if a main-track square has an allied blockade (2+ pawns of the given color).
 */
export function hasColorBlockadeAt(
  match: Match,
  boardIndex: number,
  color: PlayerColor
): boolean {
  if (!match.rules.blockadesEnabled) {
    return false;
  }
  const occupants = getPawnsAtBoardIndex(match, boardIndex);
  let count = 0;
  for (const p of occupants) {
    if (p.color === color) count++;
  }
  return count >= 2;
}

/**
 * Computes all legal actions for the active player given match.diceValue.
 */
export function getLegalActions(match: Match): LegalAction[] {
  if (match.diceValue === null || match.status === 'GAME_OVER') {
    return [];
  }
  const player = match.players[match.currentPlayerIndex];
  if (!player || player.forfeited || player.hasFinished) {
    return [];
  }

  const dice = match.diceValue;
  const actions: LegalAction[] = [];
  const startBoardIdx = COLOR_START_OFFSETS[player.color];
  const startBlockedByEnemy = hasEnemyBlockadeAt(match, startBoardIdx, player.color);

  for (const pawn of player.pawns) {
    if (pawn.state === 'BASE') {
      if ((match.rules.exitRoll === null || dice === match.rules.exitRoll) && !startBlockedByEnemy) {
        actions.push({
          type: 'EXIT_BASE',
          pawnId: pawn.id,
          targetProgress: 0,
        });
      }
    } else if (pawn.state === 'PRISONER') {
      if (
        match.rules.captureAction === 'IMPRISON_IN_CAMP' &&
        dice === 6 &&
        pawn.prisonCampOwnerId !== null
      ) {
        actions.push({
          type: 'RELEASE_PRISONER',
          pawnId: pawn.id,
          fromCampPlayerId: pawn.prisonCampOwnerId,
          targetProgress: -1,
        });
      }
    } else if (pawn.state === 'TRACK' || pawn.state === 'HOME_PATH') {
      const targetProgress = pawn.progress + dice;

      // Exact finish check
      if (match.rules.exactFinishRequired && targetProgress > FINISHED_PROGRESS) {
        continue;
      }

      // Check every step along the main track for enemy blockades
      let blocked = false;
      if (match.rules.blockadesEnabled) {
        const lastTrackStep = Math.min(targetProgress, HOME_PATH_START_PROGRESS - 1);
        for (let step = pawn.progress + 1; step <= lastTrackStep; step++) {
          const stepBoardIdx = getBoardIndex(player.color, step);
          if (
            stepBoardIdx !== null &&
            hasEnemyBlockadeAt(match, stepBoardIdx, player.color)
          ) {
            blocked = true;
            break;
          }
        }
      }

      if (!blocked) {
        actions.push({
          type: 'MOVE_PAWN',
          pawnId: pawn.id,
          fromProgress: pawn.progress,
          toProgress: Math.min(targetProgress, FINISHED_PROGRESS),
        });
      }
    }
  }

  return actions;
}
