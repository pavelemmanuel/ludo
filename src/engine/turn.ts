import {
  cloneMatch,
  getLegalActions,
  getPawnsAtBoardIndex,
  hasColorBlockadeAt,
} from './moves';
import {
  FINISHED_PROGRESS,
  getBoardIndex,
  HOME_PATH_START_PROGRESS,
  isProtectedSquare,
} from './rulesets';
import { GameEvent, LegalAction, Match } from './types';

function updateDeadline(match: Match): void {
  match.turnDeadlineMs =
    match.rules.turnTimeoutSeconds !== null && match.status !== 'GAME_OVER'
      ? Date.now() + match.rules.turnTimeoutSeconds * 1000
      : null;
}

export function advanceToNextActivePlayer(match: Match, events: GameEvent[] = []): void {
  const total = match.players.length;
  let nextIdx = match.currentPlayerIndex;
  for (let i = 1; i <= total; i++) {
    const candidateIdx = (match.currentPlayerIndex + i) % total;
    const candidate = match.players[candidateIdx];
    if (!candidate.hasFinished && !candidate.forfeited) {
      nextIdx = candidateIdx;
      break;
    }
  }
  match.currentPlayerIndex = nextIdx;
  match.diceValue = null;
  match.consecutiveSixes = 0;
  match.turnNumber += 1;
  match.status = 'ROLL_DICE';
  updateDeadline(match);
  events.push({
    type: 'TURN_ENDED',
    nextPlayerId: match.players[nextIdx].id,
  });
}

function checkActivePlayersRemaining(match: Match): number {
  return match.players.filter((p) => !p.hasFinished && !p.forfeited).length;
}

export function rollDice(
  inputMatch: Match,
  playerId: string,
  rng?: () => number
): { match: Match; events: GameEvent[]; legalActions: LegalAction[] } {
  if (inputMatch.status !== 'ROLL_DICE') {
    throw new Error(`Cannot roll dice when match status is ${inputMatch.status}`);
  }
  const currentPlayer = inputMatch.players[inputMatch.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    throw new Error('Action rejected: cannot roll dice out of turn.');
  }

  const match = cloneMatch(inputMatch);
  const events: GameEvent[] = [];

  const rawValue = rng
    ? rng()
    : Math.floor(Math.random() * match.rules.diceFaces) + 1;
  const value = Math.max(1, Math.min(match.rules.diceFaces, Math.round(rawValue)));
  match.diceValue = value;

  if (value === 6) {
    match.consecutiveSixes += 1;
  } else {
    match.consecutiveSixes = 0;
  }

  // The optional penalty ends the turn before the third six can be played.
  if (
    match.rules.thirdSixPenaltyEnabled === true &&
    value === 6 &&
    match.consecutiveSixes >= match.rules.maxConsecutiveSixes
  ) {
    events.push({
      type: 'DICE_ROLLED',
      playerId,
      value,
      cancelledByThirdSix: true,
    });
    advanceToNextActivePlayer(match, events);
    return { match, events, legalActions: [] };
  }

  events.push({
    type: 'DICE_ROLLED',
    playerId,
    value,
    cancelledByThirdSix: false,
  });

  const legalActions = getLegalActions(match);
  if (legalActions.length === 0) {
    advanceToNextActivePlayer(match, events);
    return { match, events, legalActions: [] };
  }

  match.status = 'SELECT_PAWN';
  updateDeadline(match);
  return { match, events, legalActions };
}

export function rollWithForcedMove(match: Match, playerId: string, rng?: () => number): { match: Match; events: GameEvent[] }[] {
  const { legalActions, ...rolled } = rollDice(match, playerId, rng);
  if (legalActions.length === 1) {
    // Keep separate snapshots so the board waits for the die before animating the move.
    return [rolled, executeAction(rolled.match, playerId, legalActions[0])];
  }
  return [rolled];
}

export function executeAction(
  inputMatch: Match,
  playerId: string,
  action: LegalAction
): { match: Match; events: GameEvent[] } {
  if (inputMatch.status !== 'SELECT_PAWN') {
    throw new Error(`Cannot execute pawn action in status ${inputMatch.status}`);
  }
  const currentPlayer = inputMatch.players[inputMatch.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    throw new Error('Action rejected: out of turn.');
  }

  const legalActions = getLegalActions(inputMatch);
  const isLegal = legalActions.some(
    (a) =>
      a.type === action.type &&
      a.pawnId === action.pawnId &&
      (a.type !== 'MOVE_PAWN' ||
        (action.type === 'MOVE_PAWN' && a.toProgress === action.toProgress))
  );
  if (!isLegal) {
    throw new Error('Action rejected: illegal pawn move.');
  }

  const match = cloneMatch(inputMatch);
  const events: GameEvent[] = [];
  const player = match.players[match.currentPlayerIndex];
  const pawn = player.pawns.find((p) => p.id === action.pawnId)!;
  const rolledSix = match.diceValue === 6;

  const prevBoardIdx =
    pawn.state === 'TRACK' ? getBoardIndex(pawn.color, pawn.progress) : null;
  const hadBlockadeBefore =
    prevBoardIdx !== null && hasColorBlockadeAt(match, prevBoardIdx, pawn.color);

  let landedBoardIdx: number | null = null;
  let capturedAny = false;
  let finishedPawn = false;

  if (action.type === 'EXIT_BASE') {
    pawn.state = 'TRACK';
    pawn.progress = 0;
    pawn.prisonCampOwnerId = null;
    landedBoardIdx = getBoardIndex(pawn.color, 0)!;
    events.push({
      type: 'PAWN_EXITED',
      pawnId: pawn.id,
      boardIndex: landedBoardIdx,
    });
  } else if (action.type === 'RELEASE_PRISONER') {
    const fromCamp = pawn.prisonCampOwnerId || action.fromCampPlayerId;
    pawn.state = 'BASE';
    pawn.progress = -1;
    pawn.prisonCampOwnerId = null;
    events.push({
      type: 'PAWN_RELEASED',
      pawnId: pawn.id,
      fromCampPlayerId: fromCamp,
    });
  } else if (action.type === 'MOVE_PAWN') {
    const fromProgress = pawn.progress;
    const toProgress = action.toProgress;
    pawn.progress = toProgress;

    if (toProgress === FINISHED_PROGRESS) {
      pawn.state = 'FINISHED';
      finishedPawn = true;
    } else if (toProgress >= HOME_PATH_START_PROGRESS) {
      pawn.state = 'HOME_PATH';
    } else {
      pawn.state = 'TRACK';
      landedBoardIdx = getBoardIndex(pawn.color, toProgress);
    }

    events.push({
      type: 'PAWN_MOVED',
      pawnId: pawn.id,
      fromProgress,
      toProgress,
    });

    if (finishedPawn) {
      events.push({
        type: 'PAWN_FINISHED',
        pawnId: pawn.id,
      });
    }
  }

  // Check if leaving dissolved an allied blockade
  if (
    prevBoardIdx !== null &&
    hadBlockadeBefore &&
    !hasColorBlockadeAt(match, prevBoardIdx, pawn.color)
  ) {
    events.push({
      type: 'BLOCKADE_DISSOLVED',
      color: pawn.color,
      boardIndex: prevBoardIdx,
    });
  }

  // Check capture on main track (LUD-021..032 & R-08..09)
  if (landedBoardIdx !== null && match.rules.captureAction !== 'NONE' && !isProtectedSquare(landedBoardIdx, match.rules)) {
    const occupants = getPawnsAtBoardIndex(match, landedBoardIdx);
    const enemyPawns = occupants.filter((p) => p.ownerId !== pawn.ownerId);

    // Only an isolated enemy pawn can be captured.
    if (enemyPawns.length === 1) {
      const victim = enemyPawns[0];
      capturedAny = true;
      if (match.rules.captureAction === 'IMPRISON_IN_CAMP') {
        victim.state = 'PRISONER';
        victim.progress = -1;
        victim.prisonCampOwnerId = player.id;
        events.push({
          type: 'PAWN_CAPTURED',
          captorPawnId: pawn.id,
          capturedPawnId: victim.id,
          outcome: 'PRISON',
          prisonCampOwnerId: player.id,
        });
      } else {
        victim.state = 'BASE';
        victim.progress = -1;
        victim.prisonCampOwnerId = null;
        events.push({
          type: 'PAWN_CAPTURED',
          captorPawnId: pawn.id,
          capturedPawnId: victim.id,
          outcome: 'BASE',
          prisonCampOwnerId: null,
        });
      }
    }
  }

  if (landedBoardIdx !== null && hasColorBlockadeAt(match, landedBoardIdx, pawn.color)) {
    events.push({
      type: 'BLOCKADE_FORMED',
      color: pawn.color,
      boardIndex: landedBoardIdx,
    });
  }

  // Check victory immediately after move (LUD-050 & R-31)
  const allPawnsFinished = player.pawns.every((p) => p.state === 'FINISHED');
  if (allPawnsFinished && !player.hasFinished) {
    player.hasFinished = true;
    match.rankings.push(player.id);

    if (
      match.winMode === 'CLASSIC' ||
      checkActivePlayersRemaining(match) <= 1
    ) {
      // Add remaining last active player to rankings if full ranking
      if (match.winMode === 'FULL_RANKING') {
        const last = match.players.find((p) => !p.hasFinished && !p.forfeited);
        if (last && !match.rankings.includes(last.id)) {
          match.rankings.push(last.id);
        }
      }
      match.status = 'GAME_OVER';
      match.diceValue = null;
      updateDeadline(match);
      events.push({
        type: 'MATCH_WON',
        winnerId: match.rankings[0],
        rankings: [...match.rankings],
      });
      return { match, events };
    }
  }

  // Non-cumulative extra roll calculation (LUD-025, LUD-040 & R-12, R-22, R-27)
  if (!player.hasFinished) {
    let extraReason: 'SIX' | 'CAPTURE' | 'FINISH' | null = null;
    if (rolledSix && match.rules.extraRollOnSix) {
      extraReason = 'SIX';
    } else if (capturedAny && match.rules.extraRollOnCapture) {
      extraReason = 'CAPTURE';
    } else if (finishedPawn && match.rules.extraRollOnFinish) {
      extraReason = 'FINISH';
    }

    if (extraReason !== null) {
      match.diceValue = null;
      match.status = 'ROLL_DICE';
      updateDeadline(match);
      events.push({
        type: 'EXTRA_ROLL_GRANTED',
        playerId: player.id,
        reason: extraReason,
      });
      return { match, events };
    }
  }

  advanceToNextActivePlayer(match, events);
  return { match, events };
}

/**
 * Forfeits a player (FR-027): removes their active pawns from the track while keeping
 * their Prison Camp intact in African Ludo so opponents can still release prisoners on a 6.
 */
export function forfeitPlayer(
  inputMatch: Match,
  playerId: string
): { match: Match; events: GameEvent[] } {
  const match = cloneMatch(inputMatch);
  const events: GameEvent[] = [];
  const playerIdx = match.players.findIndex((p) => p.id === playerId);
  if (playerIdx === -1 || match.players[playerIdx].forfeited) {
    return { match, events };
  }

  const player = match.players[playerIdx];
  player.forfeited = true;
  player.connected = false;

  // Remove forfeited player's non-finished pawns from the track back to their base
  for (const pawn of player.pawns) {
    if (pawn.state !== 'FINISHED') {
      pawn.state = 'BASE';
      pawn.progress = -1;
      pawn.prisonCampOwnerId = null;
    }
  }

  events.push({
    type: 'PLAYER_FORFEITED',
    playerId,
  });

  // Check if only one active player remains
  const activePlayers = match.players.filter((p) => !p.hasFinished && !p.forfeited);
  if (activePlayers.length <= 1 && match.status !== 'GAME_OVER') {
    if (activePlayers.length === 1 && !match.rankings.includes(activePlayers[0].id)) {
      match.rankings.push(activePlayers[0].id);
    }
    if (match.rankings.length > 0) {
      match.status = 'GAME_OVER';
      match.diceValue = null;
      updateDeadline(match);
      events.push({
        type: 'MATCH_WON',
        winnerId: match.rankings[0],
        rankings: [...match.rankings],
      });
      return { match, events };
    }
  }

  if (match.currentPlayerIndex === playerIdx && match.status !== 'GAME_OVER') {
    advanceToNextActivePlayer(match, events);
  }

  return { match, events };
}

/**
 * Deterministic turn timeout handler (FR-031 & LUD-054).
 */
export function handleTurnTimeout(
  inputMatch: Match
): { match: Match; events: GameEvent[] } {
  if (inputMatch.status === 'GAME_OVER') {
    return { match: inputMatch, events: [] };
  }
  const currentPlayer = inputMatch.players[inputMatch.currentPlayerIndex];
  if (inputMatch.status === 'SELECT_PAWN') {
    const legal = getLegalActions(inputMatch);
    if (legal.length === 1) {
      return executeAction(inputMatch, currentPlayer.id, legal[0]);
    }
  }

  const match = cloneMatch(inputMatch);
  const events: GameEvent[] = [];
  advanceToNextActivePlayer(match, events);
  return { match, events };
}
