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
import { GameEvent, LegalAction, Match, Pawn, TurnAction } from './types';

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
  discardPendingTurn(match);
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

function discardPendingTurn(match: Match): void {
  if (match.pendingTurn) {
    match.players[match.currentPlayerIndex].pawns = match.pendingTurn.startingPawns;
    delete match.pendingTurn;
  }
}

function cancelTurn(match: Match, events: GameEvent[]): void {
  events.push({ type: 'TURN_CANCELLED' });
  advanceToNextActivePlayer(match, events);
}

function isFinishAction(action: LegalAction): boolean {
  return action.type === 'MOVE_PAWN' && action.toProgress === FINISHED_PROGRESS;
}

export function canPassTurn(match: Match, actions = getLegalActions(match)): boolean {
  return match.rules.rulesetId === 'AFRICAN' && match.status === 'SELECT_PAWN' &&
    actions.length > 0 && actions.every(isFinishAction);
}

export function getForcedAction(match: Match, actions = getLegalActions(match)): LegalAction | undefined {
  if (actions.length === 1 && !canPassTurn(match, actions)) return actions[0];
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

  if (match.rules.rulesetId === 'AFRICAN') {
    match.pendingTurn ??= { dice: [], startingPawns: currentPlayer.pawns.map((pawn) => ({ ...pawn })) };
    match.pendingTurn.dice.push(value);
    if (value === 6 && match.rules.extraRollOnSix) {
      match.diceValue = null;
      updateDeadline(match);
      events.push({ type: 'EXTRA_ROLL_GRANTED', playerId, reason: 'SIX' });
      return { match, events, legalActions: [] };
    }
    match.diceValue = match.pendingTurn.dice[0];
  }

  const legalActions = getLegalActions(match);
  if (legalActions.length === 0) {
    if (match.pendingTurn && match.pendingTurn.dice.length > 1) {
      cancelTurn(match, events);
    } else {
      advanceToNextActivePlayer(match, events);
    }
    return { match, events, legalActions: [] };
  }

  match.status = 'SELECT_PAWN';
  updateDeadline(match);
  return { match, events, legalActions };
}

export function rollWithForcedMove(match: Match, playerId: string, rng?: () => number): { match: Match; events: GameEvent[] }[] {
  const { legalActions, ...rolled } = rollDice(match, playerId, rng);
  const forced = getForcedAction(rolled.match, legalActions);
  if (forced) {
    // Keep separate snapshots so the board waits for the die before animating the move.
    return [rolled, executeAction(rolled.match, playerId, forced)];
  }
  return [rolled];
}

export function executeAction(
  inputMatch: Match,
  playerId: string,
  action: TurnAction
): { match: Match; events: GameEvent[] } {
  if (inputMatch.status !== 'SELECT_PAWN') {
    throw new Error(`Cannot execute pawn action in status ${inputMatch.status}`);
  }
  const currentPlayer = inputMatch.players[inputMatch.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    throw new Error('Action rejected: out of turn.');
  }

  const legalActions = getLegalActions(inputMatch);
  if (action.type === 'PASS_TURN') {
    if (!canPassTurn(inputMatch, legalActions)) {
      throw new Error('Action rejected: cannot pass this turn.');
    }
    const match = cloneMatch(inputMatch);
    const events: GameEvent[] = [];
    advanceToNextActivePlayer(match, events);
    return { match, events };
  }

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
  const pawnIndex = player.pawns.findIndex((p) => p.id === action.pawnId);
  const pawn = player.pawns[pawnIndex];
  if (action.type === 'EXIT_BASE') {
    pawn.state = 'TRACK';
    pawn.progress = 0;
    pawn.prisonCampOwnerId = null;
    events.push({
      type: 'PAWN_EXITED',
      pawnId: pawn.id,
      boardIndex: getBoardIndex(pawn.color, 0)!,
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
    } else if (toProgress >= HOME_PATH_START_PROGRESS) {
      pawn.state = 'HOME_PATH';
    } else {
      pawn.state = 'TRACK';
    }

    events.push({
      type: 'PAWN_MOVED',
      pawnId: pawn.id,
      fromProgress,
      toProgress,
    });
  }

  const pendingTurn = match.pendingTurn;
  if (pendingTurn) {
    pendingTurn.dice.shift();
    if (pendingTurn.dice.length > 0) {
      match.diceValue = pendingTurn.dice[0];
      if (getLegalActions(match).length === 0) {
        events.length = 0;
        cancelTurn(match, events);
        return { match, events };
      }
      updateDeadline(match);
      return { match, events };
    }
    delete match.pendingTurn;
  }

  const previousIndex = getBoardIndex(pawn.color, currentPlayer.pawns[pawnIndex].progress);
  if (!pendingTurn && previousIndex !== null && hasColorBlockadeAt(inputMatch, previousIndex, pawn.color) &&
      !hasColorBlockadeAt(match, previousIndex, pawn.color)) {
    events.push({ type: 'BLOCKADE_DISSOLVED', color: pawn.color, boardIndex: previousIndex });
  }

  const startingPawns = pendingTurn?.startingPawns ?? currentPlayer.pawns;
  const { capturedAny, finishedPawn } = resolvePawnEffects(match, startingPawns, events);
  if (pendingTurn && match.rules.blockadesEnabled) {
    resolveBlockades(startingPawns, player.pawns, events);
  } else if (!pendingTurn) {
    const landing = getBoardIndex(pawn.color, pawn.progress);
    if (landing !== null && hasColorBlockadeAt(match, landing, pawn.color)) {
      events.push({ type: 'BLOCKADE_FORMED', color: pawn.color, boardIndex: landing });
    }
  }
  const rolledSix = !pendingTurn && match.diceValue === 6;

  // Check victory after resolving all dice in play.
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

function getBlockades(pawns: Pawn[]) {
  const occupied = new Set<string>();
  const blockades = new Map<string, { boardIndex: number; color: Pawn['color'] }>();
  for (const pawn of pawns) {
    if (pawn.state !== 'TRACK') continue;
    const boardIndex = getBoardIndex(pawn.color, pawn.progress)!;
    const key = `${pawn.color}:${boardIndex}`;
    if (occupied.has(key)) blockades.set(key, { boardIndex, color: pawn.color });
    occupied.add(key);
  }
  return blockades;
}

function resolveBlockades(startingPawns: Pawn[], finalPawns: Pawn[], events: GameEvent[]): void {
  const before = getBlockades(startingPawns);
  const after = getBlockades(finalPawns);
  for (const [key, blockade] of before) {
    if (!after.has(key)) events.push({ type: 'BLOCKADE_DISSOLVED', ...blockade });
  }
  for (const [key, blockade] of after) {
    if (!before.has(key)) events.push({ type: 'BLOCKADE_FORMED', ...blockade });
  }
}

function resolvePawnEffects(match: Match, startingPawns: Pawn[], events: GameEvent[]) {
  const player = match.players[match.currentPlayerIndex];
  let capturedAny = false;
  let finishedPawn = false;
  for (const [index, pawn] of player.pawns.entries()) {
    const startingPawn = startingPawns[index];
    if (pawn.state === 'FINISHED' && startingPawn.state !== 'FINISHED') {
      events.push({ type: 'PAWN_FINISHED', pawnId: pawn.id });
      finishedPawn = true;
    }
    if (pawn.state !== 'TRACK' || pawn.progress === startingPawn.progress) continue;
    const landing = getBoardIndex(pawn.color, pawn.progress)!;
    if (match.rules.captureAction === 'NONE' || isProtectedSquare(landing, match.rules)) continue;

    const enemies = getPawnsAtBoardIndex(match, landing).filter((occupant) => occupant.ownerId !== player.id);
    if (enemies.length !== 1) continue;

    const [victim] = enemies;
    const imprison = match.rules.captureAction === 'IMPRISON_IN_CAMP';
    victim.state = imprison ? 'PRISONER' : 'BASE';
    victim.progress = -1;
    victim.prisonCampOwnerId = imprison ? player.id : null;
    capturedAny = true;
    events.push({
      type: 'PAWN_CAPTURED',
      captorPawnId: pawn.id,
      capturedPawnId: victim.id,
      outcome: imprison ? 'PRISON' : 'BASE',
      prisonCampOwnerId: victim.prisonCampOwnerId,
    });
  }

  return { capturedAny, finishedPawn };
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
  if (match.currentPlayerIndex === playerIdx) discardPendingTurn(match);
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
    discardPendingTurn(match);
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
    const forced = getForcedAction(inputMatch);
    if (forced) return executeAction(inputMatch, currentPlayer.id, forced);
  }

  const match = cloneMatch(inputMatch);
  const events: GameEvent[] = [];
  advanceToNextActivePlayer(match, events);
  return { match, events };
}
