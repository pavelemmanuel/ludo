import { getLegalActions } from './moves';
import { AFRICAN_RULESET, HOME_PATH_START_PROGRESS, normalizeRulesetId } from './rulesets';
import { advanceToNextActivePlayer, executeAction, getForcedAction } from './turn';
import { Match } from './types';

const PROGRESS_VERSION = 2;

export function serializeMatch(match: Match): string {
  return JSON.stringify({ ...match, progressVersion: PROGRESS_VERSION });
}

export function deserializeMatch(raw: string): Match {
  const parsed = JSON.parse(raw) as (Match & { progressVersion?: number }) | null;
  if (!parsed || typeof parsed.gameId !== 'string' || !Array.isArray(parsed.players)) {
    throw new Error('Invalid serialized Match payload.');
  }
  const { progressVersion, ...match } = parsed;
  match.rules.rulesetId = normalizeRulesetId(match.rules.rulesetId);
  match.rules.directFinishFromLane ??= match.rules.rulesetId === 'AFRICAN';
  match.rules.blockadesBlockAlliedPassage ??= match.rules.rulesetId === 'AFRICAN';
  if (match.rules.rulesetId === 'AFRICAN') {
    match.rules.extraRollOnCapture = AFRICAN_RULESET.extraRollOnCapture;
    match.rules.extraRollOnFinish = AFRICAN_RULESET.extraRollOnFinish;
  }
  match.rules.thirdSixPenaltyEnabled = match.rules.thirdSixPenaltyEnabled === true;
  if (progressVersion === undefined) {
    for (const player of match.players) {
      for (const pawn of player.pawns) {
        if (pawn.state === 'TRACK' && pawn.progress === HOME_PATH_START_PROGRESS) {
          // Keep the distance traveled and move the pawn into its private lane.
          pawn.state = 'HOME_PATH';
        } else if (pawn.state === 'HOME_PATH' || pawn.state === 'FINISHED') {
          pawn.progress -= 1;
        }
      }
    }
  }
  if (match.status === 'SELECT_PAWN' && !match.pendingTurn) {
    const player = match.players[match.currentPlayerIndex];
    if (match.rules.rulesetId === 'AFRICAN' && match.diceValue === 6 && match.rules.extraRollOnSix) {
      match.pendingTurn = { dice: [6], startingPawns: player.pawns.map((pawn) => ({ ...pawn })) };
      match.diceValue = null;
      match.status = 'ROLL_DICE';
      return match;
    }
    const actions = getLegalActions(match);
    const forced = getForcedAction(match, actions);
    if (forced) return executeAction(match, player.id, forced).match;
    // An older save can be waiting on moves that are no longer legal.
    if (actions.length === 0) advanceToNextActivePlayer(match);
  }
  return match;
}
