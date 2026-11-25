import { describe, expect, it } from 'vitest';
import { createMatch } from '../../src/engine/moves';
import { FINISHED_PROGRESS } from '../../src/engine/rulesets';
import { deserializeMatch, serializeMatch } from '../../src/engine/serializer';
import { rollWithForcedMove } from '../../src/engine/turn';
import type { RulesetId } from '../../src/engine/types';

function createLocalMatch(rulesetId: RulesetId = 'STANDARD') {
  return createMatch({ playMode: 'SINGLE_DEVICE', rulesetId, startingPlayerIndex: 0,
    players: [{ name: 'Red', color: 'RED', type: 'HUMAN' }, { name: 'Yellow', color: 'YELLOW', type: 'HUMAN' }],
  });
}

describe('automatic play after a die roll', () => {
  it.each(['STANDARD', 'AFRICAN', 'CUSTOM'] as const)('passes an unplayable six in %s even with the six bonus enabled', (rulesetId) => {
    const match = createLocalMatch(rulesetId);
    const [player, next] = match.players;
    expect(match.rules.extraRollOnSix).toBe(true);
    for (const pawn of player.pawns) Object.assign(pawn, { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 1 });
    match.consecutiveSixes = 1;

    const updates = rollWithForcedMove(match, player.id, () => 6);
    expect(updates).toMatchObject([{
      match: { status: 'ROLL_DICE', currentPlayerIndex: 1, diceValue: null, turnNumber: 2, consecutiveSixes: 0 },
      events: [
        { type: 'DICE_ROLLED', playerId: player.id, value: 6, cancelledByThirdSix: false },
        { type: 'TURN_ENDED', nextPlayerId: next.id },
      ],
    }]);
    expect(updates[0].match.players[0].pawns).toEqual(player.pawns);
  });

  it('does not choose a pawn when several can exit and advances normally with no legal moves', () => {
    const match = createLocalMatch();
    const [player] = match.players;
    expect(rollWithForcedMove(match, player.id, () => 6)).toMatchObject([{ match: { status: 'SELECT_PAWN' } }]);
    expect(rollWithForcedMove(match, player.id, () => 2)).toMatchObject([{ match: { status: 'ROLL_DICE', currentPlayerIndex: 1 } }]);
  });

  it.each(['EXIT_BASE', 'RELEASE_PRISONER'] as const)('plays a sole %s action and keeps the six reroll', (type) => {
    const match = createLocalMatch('AFRICAN');
    const [player, opponent] = match.players;
    const [pawn, ...finished] = player.pawns;
    for (const other of finished) Object.assign(other, { state: 'FINISHED', progress: FINISHED_PROGRESS });
    if (type === 'RELEASE_PRISONER') Object.assign(pawn, { state: 'PRISONER', prisonCampOwnerId: opponent.id });

    const [rolled, moved] = rollWithForcedMove(match, player.id, () => 6);
    expect(rolled.match.players[0].pawns[0]).toEqual(pawn);
    expect(moved.events).toMatchObject([
      { type: type === 'EXIT_BASE' ? 'PAWN_EXITED' : 'PAWN_RELEASED', pawnId: pawn.id },
      { type: 'EXTRA_ROLL_GRANTED', reason: 'SIX' },
    ]);
    expect(moved.match.players[0].pawns[0].state).toBe(type === 'EXIT_BASE' ? 'TRACK' : 'BASE');
    expect(moved.match.currentPlayerIndex).toBe(0);
  });

  it('plays a sole pending move when restoring an older save', () => {
    const match = createLocalMatch();
    const [player] = match.players;
    Object.assign(player.pawns[0], { state: 'TRACK', progress: 4 });
    const [rolled, moved] = rollWithForcedMove(match, player.id, () => 2);
    expect(deserializeMatch(serializeMatch(rolled.match))).toEqual(moved.match);
  });
});
