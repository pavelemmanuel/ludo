import {
  COLOR_START_OFFSETS,
  DIAGONAL_PAIR_LEADS,
  FINISHED_PROGRESS,
  getBoardIndex,
  getPlayerColors,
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
  const diagonalPairs = params.seatMode === 'DIAGONAL_PAIRS';
  if (diagonalPairs && params.players.length !== DIAGONAL_PAIR_LEADS.length) {
    throw new Error('Diagonal pairs require exactly two players.');
  }
  const setups = diagonalPairs
    ? params.players.map((player, index) => ({ ...player, color: DIAGONAL_PAIR_LEADS[index] }))
    : params.players;
  const seenColors = new Set<PlayerColor>();
  for (const p of setups) {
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

  const players: Player[] = setups.map((setup, idx) => {
    const playerId = setup.id || `player_${idx + 1}_${setup.color.toLowerCase()}`;
    const pawns = getPlayerColors(setup.color, params.seatMode).flatMap((color) =>
      Array.from({ length: rules.pawnsPerPlayer }, (_, pIdx): Pawn => ({
        id: `${color.toLowerCase()}_${pIdx + 1}`,
        ownerId: playerId,
        color,
        state: 'BASE',
        progress: -1,
        prisonCampOwnerId: null,
      })),
    );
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
    seatMode: params.seatMode,
    winMode: params.winMode || 'CLASSIC',
    rules: diagonalPairs ? { ...rules, maxPlayers: 2, pawnsPerPlayer: rules.pawnsPerPlayer * 2 } : rules,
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
 * Checks if an opponent has at least two pawns of the same color on a main-track square.
 */
export function hasEnemyBlockadeAt(
  match: Match,
  boardIndex: number,
  moverId: string
): boolean {
  if (!match.rules.blockadesEnabled) {
    return false;
  }
  const occupants = getPawnsAtBoardIndex(match, boardIndex);
  const countsByColor = new Map<PlayerColor, number>();
  for (const p of occupants) {
    if (p.ownerId !== moverId) {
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
  const playerColors = getPlayerColors(player.color, match.seatMode);
  const activeOpponentStarts = match.rules.blockadesEnabled
    ? new Set(match.players
        .filter((opponent) => opponent.id !== player.id && !opponent.forfeited && !opponent.hasFinished)
        .flatMap((opponent) => getPlayerColors(opponent.color, match.seatMode).map((color) => COLOR_START_OFFSETS[color])))
    : undefined;
  const blockAlliedPassage = match.rules.blockadesBlockAlliedPassage ?? (match.rules.rulesetId === 'AFRICAN');
  const directFinishFromLane = match.rules.directFinishFromLane ?? (match.rules.rulesetId === 'AFRICAN');

  for (const pawn of player.pawns) {
    if (pawn.state === 'BASE') {
      if ((match.rules.exitRoll === null || dice === match.rules.exitRoll) &&
          !hasEnemyBlockadeAt(match, COLOR_START_OFFSETS[pawn.color], player.id)) {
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
      const mustFinishFromLane = directFinishFromLane && pawn.state === 'HOME_PATH';

      if (
        (mustFinishFromLane && targetProgress !== FINISHED_PROGRESS) ||
        (match.rules.exactFinishRequired && targetProgress > FINISHED_PROGRESS)
      ) {
        continue;
      }

      const landing = getBoardIndex(pawn.color, targetProgress);
      if (
        landing !== null && activeOpponentStarts?.has(landing) &&
        getPawnsAtBoardIndex(match, landing).some((occupant) => occupant.color === pawn.color)
      ) {
        continue;
      }

      // A move may land on an allied blockade but cannot pass through it when that rule is enabled.
      let blocked = false;
      if (match.rules.blockadesEnabled) {
        const lastTrackStep = Math.min(targetProgress, HOME_PATH_START_PROGRESS - 1);
        for (let step = pawn.progress + 1; step <= lastTrackStep; step++) {
          const stepBoardIdx = getBoardIndex(pawn.color, step);
          if (
            stepBoardIdx !== null &&
            (hasEnemyBlockadeAt(match, stepBoardIdx, player.id) ||
              (blockAlliedPassage && step < targetProgress && playerColors.some((color) => hasColorBlockadeAt(match, stepBoardIdx, color))))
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
