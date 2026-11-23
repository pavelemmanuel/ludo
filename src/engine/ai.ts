import { getPawnsAtBoardIndex, hasColorBlockadeAt } from './moves';
import {
  FINISHED_PROGRESS,
  getBoardIndex,
  HOME_PATH_START_PROGRESS,
  isProtectedSquare,
} from './rulesets';
import { LegalAction, Match, Player } from './types';

function scoreAction(
  match: Match,
  player: Player,
  action: LegalAction,
  difficulty: 'AI_NORMAL' | 'AI_HARD'
): number {
  let score = 0;
  const pawn = player.pawns.find((p) => p.id === action.pawnId)!;

  const targetProgress =
    action.type === 'MOVE_PAWN' ? action.toProgress : action.targetProgress;
  const targetBoardIdx =
    targetProgress < HOME_PATH_START_PROGRESS
      ? getBoardIndex(player.color, targetProgress)
      : null;

  // 1. Finishing a pawn is highest priority
  if (targetProgress === FINISHED_PROGRESS) {
    score += 180;
  } else if (targetProgress >= HOME_PATH_START_PROGRESS) {
    score += 90 + targetProgress;
  }

  // 2. Check capture opportunity
  if (targetBoardIdx !== null && match.rules.captureAction !== 'NONE' && !isProtectedSquare(targetBoardIdx, match.rules)) {
    const occupants = getPawnsAtBoardIndex(match, targetBoardIdx);
    const enemies = occupants.filter((p) => p.color !== player.color);
    if (enemies.length === 1) {
      score += match.rules.captureAction === 'IMPRISON_IN_CAMP' ? 160 : 140;
    }
  }

  // 3. Releasing a prisoner vs exiting base
  if (action.type === 'RELEASE_PRISONER') {
    score += 115;
  } else if (action.type === 'EXIT_BASE') {
    score += 105;
  }

  // 4. Forming an allied blockade (African Ludo) or reaching a safe square (Standard)
  if (targetBoardIdx !== null) {
    if (isProtectedSquare(targetBoardIdx, match.rules)) {
      score += 55;
    }
    if (match.rules.blockadesEnabled) {
      const occupants = getPawnsAtBoardIndex(match, targetBoardIdx);
      const allies = occupants.filter((p) => p.color === player.color);
      if (allies.length >= 1) {
        score += 75; // Forms a blockade!
      }
    }
  }

  if (difficulty === 'AI_HARD') {
    // Evaluate risk of leaving an allied blockade or landing within 1..6 steps ahead of an enemy pawn
    if (action.type === 'MOVE_PAWN' && pawn.progress < HOME_PATH_START_PROGRESS) {
      const fromIdx = getBoardIndex(player.color, pawn.progress);
      if (fromIdx !== null && hasColorBlockadeAt(match, fromIdx, player.color)) {
        score -= 40; // Prefer not breaking a 2-pawn blockade unless high reward
      }
    }

    if (targetBoardIdx !== null && match.rules.captureAction !== 'NONE' && !isProtectedSquare(targetBoardIdx, match.rules)) {
      for (let dist = 1; dist <= 6; dist++) {
        const behindIdx = (targetBoardIdx - dist + 52) % 52;
        const behindOccupants = getPawnsAtBoardIndex(match, behindIdx);
        if (behindOccupants.some((p) => p.color !== player.color)) {
          score -= 25;
        }
      }
    }

    score += targetProgress * 1.2;
  } else {
    score += targetProgress * 0.5;
  }

  return score;
}

export function chooseAIAction(
  match: Match,
  legalActions: LegalAction[],
  difficulty: 'AI_EASY' | 'AI_NORMAL' | 'AI_HARD'
): LegalAction {
  if (legalActions.length === 0) {
    throw new Error('chooseAIAction called with zero legal actions');
  }
  if (legalActions.length === 1 || difficulty === 'AI_EASY') {
    const idx = Math.floor(Math.random() * legalActions.length);
    return legalActions[idx];
  }

  const player = match.players[match.currentPlayerIndex];
  let bestAction = legalActions[0];
  let bestScore = -Infinity;

  for (const action of legalActions) {
    const s = scoreAction(match, player, action, difficulty);
    if (s > bestScore) {
      bestScore = s;
      bestAction = action;
    }
  }

  return bestAction;
}
