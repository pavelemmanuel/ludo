import { HOME_PATH_START_PROGRESS, normalizeRulesetId } from './rulesets';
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
  return match;
}
