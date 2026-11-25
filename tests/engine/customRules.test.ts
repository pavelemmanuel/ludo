import { describe, expect, it } from 'vitest';
import { createMatch, getLegalActions } from '../../src/engine/moves';
import { FINISHED_PROGRESS } from '../../src/engine/rulesets';
import { deserializeMatch, serializeMatch } from '../../src/engine/serializer';
import { executeAction, rollDice } from '../../src/engine/turn';
import type { CustomRules } from '../../src/engine/types';

const players = [
  { name: 'Red', color: 'RED', type: 'HUMAN' },
  { name: 'Yellow', color: 'YELLOW', type: 'HUMAN' },
] as const;

function createCustomMatch(customRules: Partial<CustomRules>) {
  return createMatch({ playMode: 'SINGLE_DEVICE', rulesetId: 'CUSTOM', customRules, players: [...players], startingPlayerIndex: 0 });
}

describe('Custom Ludo', () => {
  it('opens the base on any roll but still requires a six to release a prisoner', () => {
    const match = createCustomMatch({ exitRoll: null, captureAction: 'IMPRISON_IN_CAMP' });
    Object.assign(match.players[0].pawns[0], { state: 'PRISONER', prisonCampOwnerId: match.players[1].id });

    expect(getLegalActions(rollDice(match, match.players[0].id, () => 2).match).map(({ type }) => type)).toEqual(['EXIT_BASE', 'EXIT_BASE', 'EXIT_BASE']);
    expect(getLegalActions(rollDice(match, match.players[0].id, () => 6).match)).toContainEqual({
      type: 'RELEASE_PRISONER', pawnId: 'red_1', targetProgress: -1, fromCampPlayerId: match.players[1].id,
    });
  });

  it('can land on an opponent without capturing or awarding a capture bonus', () => {
    const match = createCustomMatch({ captureAction: 'NONE' });
    Object.assign(match.players[0].pawns[0], { state: 'TRACK', progress: 25 });
    Object.assign(match.players[1].pawns[0], { state: 'TRACK', progress: 1 });
    const rolled = rollDice(match, match.players[0].id, () => 2).match;
    const result = executeAction(rolled, match.players[0].id, getLegalActions(rolled)[0]);

    expect(result.match.players[1].pawns[0]).toMatchObject({ state: 'TRACK', progress: 1 });
    expect(result.events.map(({ type }) => type)).not.toContain('PAWN_CAPTURED');
    expect(result.match.currentPlayerIndex).toBe(1);
  });

  it('forms a blockade on a protected square even when captures are disabled', () => {
    const match = createCustomMatch({ safeSquaresEnabled: true, blockadesEnabled: true, captureAction: 'NONE' });
    Object.assign(match.players[0].pawns[0], { state: 'TRACK', progress: 7 });
    Object.assign(match.players[0].pawns[1], { state: 'TRACK', progress: 8 });
    const rolled = rollDice(match, match.players[0].id, () => 1).match;

    expect(executeAction(rolled, match.players[0].id, getLegalActions(rolled)[0]).events).toContainEqual({
      type: 'BLOCKADE_FORMED', color: 'RED', boardIndex: 8,
    });
  });

  it.each([false, true])('applies the allied blockade passage option when set to %s', (blockadesBlockAlliedPassage) => {
    const match = createCustomMatch({ blockadesEnabled: true, blockadesBlockAlliedPassage });
    const [player] = match.players;
    const [mover, first, second] = player.pawns;
    Object.assign(mover, { state: 'TRACK', progress: 2 });
    for (const pawn of [first, second]) Object.assign(pawn, { state: 'TRACK', progress: 5 });

    expect(rollDice(match, player.id, () => 4).legalActions.some(({ pawnId }) => pawnId === mover.id))
      .toBe(!blockadesBlockAlliedPassage);
    expect(rollDice(match, player.id, () => 3).legalActions).toContainEqual({
      type: 'MOVE_PAWN', pawnId: mover.id, fromProgress: 2, toProgress: 5,
    });
  });

  it.each([false, true])('allows overshooting the finish with the finish bonus set to %s', (extraRollOnFinish) => {
    const match = createCustomMatch({ exactFinishRequired: false, extraRollOnFinish });
    Object.assign(match.players[0].pawns[0], { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 1 });
    const rolled = rollDice(match, match.players[0].id, () => 2).match;
    const result = executeAction(rolled, match.players[0].id, getLegalActions(rolled)[0]);

    expect(result.match.players[0].pawns[0]).toMatchObject({ state: 'FINISHED', progress: FINISHED_PROGRESS });
    expect(result.events.filter(({ type }) => type === 'EXTRA_ROLL_GRANTED')).toEqual(
      extraRollOnFinish ? [{ type: 'EXTRA_ROLL_GRANTED', playerId: match.players[0].id, reason: 'FINISH' }] : [],
    );
    expect(result.match.currentPlayerIndex).toBe(extraRollOnFinish ? 0 : 1);
  });

  it.each([false, true])('applies the direct lane finish option when set to %s', (directFinishFromLane) => {
    const match = createCustomMatch({ directFinishFromLane, exactFinishRequired: false });
    const [player] = match.players;
    const [pawn] = player.pawns;
    Object.assign(pawn, { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 3 });

    for (const [roll, target] of [[1, FINISHED_PROGRESS - 2], [3, FINISHED_PROGRESS], [4, FINISHED_PROGRESS]]) {
      const result = rollDice(match, player.id, () => roll);
      const action = result.legalActions.find(({ pawnId }) => pawnId === pawn.id);
      if (directFinishFromLane && roll !== 3) {
        expect(action).toBeUndefined();
      } else {
        expect(action).toMatchObject({ type: 'MOVE_PAWN', toProgress: target });
      }
    }
  });

  it('preserves custom options in saves and migrates the legacy African preset ID', () => {
    const match = createCustomMatch({ exitRoll: null, blockadesEnabled: true, directFinishFromLane: true });
    expect(deserializeMatch(serializeMatch(match)).rules).toEqual(match.rules);
    const withoutOption = (raw: string) => raw.replace(/,"directFinishFromLane":(?:true|false)/, '');
    expect(deserializeMatch(withoutOption(serializeMatch(match))).rules.directFinishFromLane).toBe(false);

    const african = createMatch({ playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', players: [...players] });
    for (const id of ['AFRICAN', 'CUSTOM_PRISON']) {
      const oldSave = serializeMatch({ ...african, rules: { ...african.rules, extraRollOnCapture: true, extraRollOnFinish: true } })
        .replace('"AFRICAN"', JSON.stringify(id));
      expect(deserializeMatch(withoutOption(oldSave)).rules).toEqual(african.rules);
    }
  });
});
