import { describe, expect, it } from 'vitest';
import { createMatch, getLegalActions } from '../../src/engine/moves';
import { executeAction, rollDice } from '../../src/engine/turn';
import type { RulesetId } from '../../src/engine/types';

const red = { name: 'Red', color: 'RED', type: 'HUMAN' } as const;
const green = { name: 'Green', color: 'GREEN', type: 'HUMAN' } as const;
const blue = { name: 'Blue', color: 'BLUE', type: 'HUMAN' } as const;

function setup(rulesetId: RulesetId = 'AFRICAN', blockadesEnabled = true, players = [red, green, blue]) {
  return createMatch({
    playMode: 'SINGLE_DEVICE', rulesetId, startingPlayerIndex: 0, players,
    customRules: { blockadesEnabled },
  });
}

describe('blockades on an opponent’s start square', () => {
  it.each(['AFRICAN', 'CUSTOM'] as const)('blocks a second pawn, while permitting passage over a single pawn in %s', (rulesetId) => {
    const match = setup(rulesetId);
    const [player, opponent] = match.players;
    const [mover, waiting] = player.pawns;
    Object.assign(mover, { state: 'TRACK', progress: 10 });
    Object.assign(waiting, { state: 'TRACK', progress: 13 });

    for (const connected of [true, false]) {
      opponent.connected = connected;
      const join = rollDice(match, player.id, () => 3);
      expect(join.legalActions.some((action) => action.pawnId === mover.id)).toBe(false);
      expect(() => executeAction(join.match, player.id, {
        type: 'MOVE_PAWN', pawnId: mover.id, fromProgress: 10, toProgress: 13,
      })).toThrow('illegal pawn move');
      expect(rollDice(match, player.id, () => 4).legalActions).toContainEqual({
        type: 'MOVE_PAWN', pawnId: mover.id, fromProgress: 10, toProgress: 14,
      });
    }
  });

  it('allows one pawn to occupy the square and lets the owner capture it when exiting', () => {
    const match = setup();
    const [player, opponent] = match.players;
    const [mover] = player.pawns;
    Object.assign(mover, { state: 'TRACK', progress: 10 });
    const rolled = rollDice(match, player.id, () => 3);
    const landed = executeAction(rolled.match, player.id, rolled.legalActions[0]).match;
    expect(landed.players[0].pawns[0].progress).toBe(13);

    Object.assign(landed.players[1].pawns[1], { state: 'TRACK', progress: 10 });
    const six = rollDice(landed, opponent.id, () => 6);
    const rolledAgain = rollDice(six.match, opponent.id, () => 2);
    const exited = executeAction(rolledAgain.match, opponent.id, rolledAgain.legalActions[0]);
    const otherMove = getLegalActions(exited.match).find(({ pawnId }) => pawnId === 'green_2')!;
    const resolved = executeAction(exited.match, opponent.id, otherMove);
    expect(resolved.match.players[0].pawns[0]).toMatchObject({ state: 'PRISONER', prisonCampOwnerId: opponent.id });
  });

  it.each(['finished', 'forfeited', 'absent', 'blockades disabled'] as const)(
    'permits landing on a same-color pawn when the start square is %s', (reason) => {
      const match = reason === 'absent' ? setup('AFRICAN', true, [red, blue]) : setup('CUSTOM', reason !== 'blockades disabled');
      const [player, opponent] = match.players;
      opponent.hasFinished = reason === 'finished';
      opponent.forfeited = reason === 'forfeited';
      const [mover, waiting] = player.pawns;
      Object.assign(mover, { state: 'TRACK', progress: 10 });
      Object.assign(waiting, { state: 'TRACK', progress: 13 });
      expect(rollDice(match, player.id, () => 3).legalActions).toContainEqual({
        type: 'MOVE_PAWN', pawnId: mover.id, fromProgress: 10, toProgress: 13,
      });
    },
  );

  it('allows a player to form a blockade on their own start square when exiting', () => {
    const match = setup();
    const [player] = match.players;
    Object.assign(player.pawns[0], { state: 'TRACK', progress: 0 });
    Object.assign(player.pawns[2], { state: 'TRACK', progress: 10 });
    const six = rollDice(match, player.id, () => 6);
    const rolled = rollDice(six.match, player.id, () => 1);
    const exit = rolled.legalActions.find((action) => action.type === 'EXIT_BASE')!;
    const result = executeAction(rolled.match, player.id, exit);
    expect(result.events.some(({ type }) => type === 'BLOCKADE_FORMED')).toBe(false);
    const otherMove = getLegalActions(result.match).find(({ pawnId }) => pawnId === 'red_3')!;
    const resolved = executeAction(result.match, player.id, otherMove);
    expect(resolved.events).toContainEqual({ type: 'BLOCKADE_FORMED', color: 'RED', boardIndex: 0 });
  });
});
