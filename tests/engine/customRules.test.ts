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

  it('allows overshooting the finish and suppresses the extra roll when configured', () => {
    const match = createCustomMatch({ exactFinishRequired: false, extraRollOnFinish: false });
    Object.assign(match.players[0].pawns[0], { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 1 });
    const rolled = rollDice(match, match.players[0].id, () => 2).match;
    const result = executeAction(rolled, match.players[0].id, getLegalActions(rolled)[0]);

    expect(result.match.players[0].pawns[0]).toMatchObject({ state: 'FINISHED', progress: FINISHED_PROGRESS });
    expect(result.match.currentPlayerIndex).toBe(1);
  });

  it('preserves custom options in saves and migrates the legacy African preset ID', () => {
    const match = createCustomMatch({ exitRoll: null, blockadesEnabled: true });
    expect(deserializeMatch(serializeMatch(match)).rules).toEqual(match.rules);

    const african = createMatch({ playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', players: [...players] });
    const oldSave = serializeMatch(african).replace('"AFRICAN"', '"CUSTOM_PRISON"');
    expect(deserializeMatch(oldSave).rules).toEqual(african.rules);
  });
});
