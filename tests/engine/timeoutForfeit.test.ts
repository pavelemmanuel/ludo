import { describe, expect, it } from 'vitest';
import { createMatch } from '../../src/engine/moves';
import { executeAction, forfeitPlayer, handleTurnTimeout, rollDice } from '../../src/engine/turn';

describe('Turn Timeout & Forfeit Rules (FR-027, FR-031)', () => {
  it('FR-027: forfeiting a player removes their pawns from board while keeping their Prison Camp active for prisoner release', () => {
    const match = createMatch({
      playMode: 'LAN',
      rulesetId: 'AFRICAN',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
        { name: 'Charlie', color: 'YELLOW', type: 'HUMAN' },
      ],
    });
    const p1 = match.players[0].id;
    const p2 = match.players[1].id;

    // Bob (p2) has a pawn on the track AND holds one of Alice's (p1) pawns in Bob's prison camp
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 10;
    match.players[0].pawns[0].state = 'PRISONER';
    match.players[0].pawns[0].prisonCampOwnerId = p2;

    // Bob forfeits (e.g., LAN disconnect grace period expired)
    const afterForfeit = forfeitPlayer(match, p2).match;
    expect(afterForfeit.players[1].forfeited).toBe(true);
    // Bob's pawns are removed from active track
    expect(afterForfeit.players[1].pawns.every((p) => p.state !== 'TRACK')).toBe(true);
    // Alice's prisoner in Bob's camp is still tracked and can be released when Alice rolls a 6
    expect(afterForfeit.players[0].pawns[0].state).toBe('PRISONER');
    expect(afterForfeit.players[0].pawns[0].prisonCampOwnerId).toBe(p2);

    Object.assign(afterForfeit.players[0].pawns[1], { state: 'TRACK', progress: 4 });
    const six = rollDice(afterForfeit, p1, () => 6);
    const r = rollDice(six.match, p1, () => 1);
    const release = r.legalActions.find((a) => a.type === 'RELEASE_PRISONER')!;
    expect(release).toBeDefined();
    const afterRelease = executeAction(r.match, p1, release).match;
    expect(afterRelease.players[0].pawns[0].state).toBe('BASE');
    expect(afterRelease.players[0].pawns[0].progress).toBe(-1);
  });

  it('FR-031 & LUD-054: handleTurnTimeout auto-executes when exactly 1 legal action exists, and passes turn when waiting to roll', () => {
    const match = createMatch({
      playMode: 'LAN',
      rulesetId: 'STANDARD',
      turnTimeoutSeconds: 30,
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // Timeout while waiting to roll -> passes turn to Bob
    const timedOutRoll = handleTurnTimeout(match);
    expect(timedOutRoll.match.currentPlayerIndex).toBe(1);

    // Timeout while in SELECT_PAWN with 1 legal action -> auto-executes that action
    match.players[0].pawns[0].state = 'TRACK';
    match.players[0].pawns[0].progress = 4;
    const rolled = rollDice(match, match.players[0].id, () => 3);
    expect(rolled.match.status).toBe('SELECT_PAWN');
    const timedOutSelect = handleTurnTimeout(rolled.match);
    expect(timedOutSelect.match.players[0].pawns[0].progress).toBe(7);
    expect(timedOutSelect.match.currentPlayerIndex).toBe(1);
  });
});
