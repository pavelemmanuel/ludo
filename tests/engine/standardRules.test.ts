import { describe, expect, it } from 'vitest';
import { createMatch, getLegalActions } from '../../src/engine/moves';
import { executeAction, rollDice } from '../../src/engine/turn';
import { FINISHED_PROGRESS, getBoardIndex } from '../../src/engine/rulesets';
import { deserializeMatch, serializeMatch } from '../../src/engine/serializer';

describe('Standard Ludo Ruleset (rules.md)', () => {
  it('LUD-001..004: initializes 2-4 players with 4 pawns in BASE and progress -1', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    expect(match.status).toBe('ROLL_DICE');
    expect(match.players).toHaveLength(2);
    expect(match.players[0].pawns).toHaveLength(4);
    expect(match.players[0].pawns.every((p) => p.state === 'BASE' && p.progress === -1)).toBe(
      true
    );
  });

  it('EDGE-001 & LUD-008: all pawns in base and roll != 6 produces no legal moves and passes turn', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    const res = rollDice(match, match.players[0].id, () => 4);
    expect(res.legalActions).toHaveLength(0);
    expect(res.match.currentPlayerIndex).toBe(1);
    expect(res.match.status).toBe('ROLL_DICE');
  });

  it('EDGE-002 & LUD-009..010, LUD-017: roll = 6 exits pawn to progress 0 and grants extra roll', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    const p1 = match.players[0].id;
    const rolled = rollDice(match, p1, () => 6);
    expect(rolled.legalActions).toHaveLength(4);
    expect(rolled.legalActions[0].type).toBe('EXIT_BASE');

    const executed = executeAction(rolled.match, p1, rolled.legalActions[0]);
    const exitedPawn = executed.match.players[0].pawns[0];
    expect(exitedPawn.state).toBe('TRACK');
    expect(exitedPawn.progress).toBe(0);
    // Grants extra roll to same player
    expect(executed.match.currentPlayerIndex).toBe(0);
    expect(executed.match.status).toBe('ROLL_DICE');
    expect(executed.match.consecutiveSixes).toBe(1);
  });

  it.each(['STANDARD', 'CUSTOM_PRISON'] as const)('keeps the turn through four sixes by default in %s', (rulesetId) => {
    let match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId,
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    const playerId = match.players[0].id;
    expect(match.rules.thirdSixPenaltyEnabled).toBe(false);

    for (let streak = 1; streak <= 4; streak++) {
      const roll = rollDice(match, playerId, () => 6);
      expect(roll.events).toContainEqual({
        type: 'DICE_ROLLED', playerId, value: 6, cancelledByThirdSix: false,
      });
      const move = roll.legalActions.find((action) => action.pawnId === 'red_1');
      expect(move).toBeDefined();
      match = executeAction(roll.match, playerId, move!).match;
      expect(match.currentPlayerIndex).toBe(0);
      expect(match.status).toBe('ROLL_DICE');
      expect(match.consecutiveSixes).toBe(streak);
    }
    expect(match.players[0].pawns[0].progress).toBe(18);
  });

  it('uses the default for an older save without a third-six setting', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    const oldSave = JSON.parse(serializeMatch(match));
    delete oldSave.rules.thirdSixPenaltyEnabled;
    expect(deserializeMatch(JSON.stringify(oldSave)).rules.thirdSixPenaltyEnabled).toBe(false);
  });

  it('EDGE-012 & LUD-019: the enabled penalty cancels the third six and ends the turn', () => {
    let match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      thirdSixPenaltyEnabled: true,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    match = deserializeMatch(serializeMatch(match));
    const p1 = match.players[0].id;

    // 1st six -> exit red_1
    let r = rollDice(match, p1, () => 6);
    match = executeAction(r.match, p1, r.legalActions[0]).match;
    expect(match.consecutiveSixes).toBe(1);

    // 2nd six -> move red_1 by 6
    r = rollDice(match, p1, () => 6);
    const moveAction = r.legalActions.find((a) => a.type === 'MOVE_PAWN')!;
    match = executeAction(r.match, p1, moveAction).match;
    expect(match.consecutiveSixes).toBe(2);
    expect(match.players[0].pawns[0].progress).toBe(6);

    // 3rd six -> cancelled immediately, turn passes to player 2, previous moves preserved
    r = rollDice(match, p1, () => 6);
    expect(r.legalActions).toHaveLength(0);
    expect(r.events.some((e) => e.type === 'DICE_ROLLED' && e.cancelledByThirdSix)).toBe(true);
    expect(r.match.currentPlayerIndex).toBe(1);
    expect(r.match.consecutiveSixes).toBe(0);
    expect(r.match.players[0].pawns[0].progress).toBe(6);
  });

  it('EDGE-008 & LUD-021..025: landing on isolated opponent on unprotected square captures it to BASE and grants 1 extra roll', () => {
    let match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // Place RED pawn at boardIndex 14 (progress 14) and GREEN pawn at boardIndex 17 (progress 4 for GREEN since offset=13)
    match.players[0].pawns[0].state = 'TRACK';
    match.players[0].pawns[0].progress = 14;
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 4; // (13 + 4) % 52 = 17 (unprotected)

    const p1 = match.players[0].id;
    const r = rollDice(match, p1, () => 3);
    const move = r.legalActions.find((a) => a.pawnId === match.players[0].pawns[0].id)!;
    const res = executeAction(r.match, p1, move);

    // Green pawn returned to BASE
    expect(res.match.players[1].pawns[0].state).toBe('BASE');
    expect(res.match.players[1].pawns[0].progress).toBe(-1);
    // Red gets extra roll
    expect(res.match.currentPlayerIndex).toBe(0);
    expect(res.match.status).toBe('ROLL_DICE');
    expect(res.events.filter((e) => e.type === 'EXTRA_ROLL_GRANTED')).toHaveLength(1);
  });

  it('EDGE-007 & LUD-026..029: protected squares (starts & stars) prevent capture and allow cohabitation', () => {
    let match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // Star square at boardIndex 21: RED progress 21, GREEN progress 8 (13+8=21)
    match.players[0].pawns[0].state = 'TRACK';
    match.players[0].pawns[0].progress = 18;
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 8; // boardIndex 21 (STAR)

    const p1 = match.players[0].id;
    const r = rollDice(match, p1, () => 3);
    const move = r.legalActions[0];
    const res = executeAction(r.match, p1, move);

    expect(res.match.players[1].pawns[0].state).toBe('TRACK');
    expect(getBoardIndex('GREEN', res.match.players[1].pawns[0].progress)).toBe(21);
    expect(getBoardIndex('RED', res.match.players[0].pawns[0].progress)).toBe(21);
    expect(res.match.currentPlayerIndex).toBe(1);
  });

  it('LUD-032: allied group of 2+ pawns on ordinary square in Standard mode is protected from single capture and does not block passage', () => {
    let match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // Two GREEN pawns on boardIndex 15 (progress 2)
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 2;
    match.players[1].pawns[1].state = 'TRACK';
    match.players[1].pawns[1].progress = 2;
    // RED pawn at progress 13 (boardIndex 13)
    match.players[0].pawns[0].state = 'TRACK';
    match.players[0].pawns[0].progress = 13;

    const p1 = match.players[0].id;
    // Roll 2 -> lands on boardIndex 15; cohabits without capturing the allied pair
    const r = rollDice(match, p1, () => 2);
    expect(r.legalActions).toHaveLength(1);
    const res = executeAction(r.match, p1, r.legalActions[0]);
    expect(res.match.players[1].pawns[0].state).toBe('TRACK');
    expect(res.match.players[1].pawns[1].state).toBe('TRACK');
  });

  it('EDGE-006, EDGE-013..014 & LUD-038..050: exact finish required, finishing grants extra roll, 4th pawn triggers immediate win', () => {
    let match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // Set three RED pawns as finished and the fourth two steps from the finish.
    for (let i = 0; i < 3; i++) {
      match.players[0].pawns[i].state = 'FINISHED';
      match.players[0].pawns[i].progress = FINISHED_PROGRESS;
    }
    match.players[0].pawns[3].state = 'HOME_PATH';
    match.players[0].pawns[3].progress = FINISHED_PROGRESS - 2;

    const p1 = match.players[0].id;
    // Roll 4 overshoots the finish and passes the turn.
    const over = rollDice(match, p1, () => 4);
    expect(over.legalActions).toHaveLength(0);
    expect(over.match.currentPlayerIndex).toBe(1);

    // Next turn back to RED, roll exact 2 -> finishes 4th pawn -> immediate GAME_OVER
    match.currentPlayerIndex = 0;
    const exact = rollDice(match, p1, () => 2);
    expect(exact.legalActions).toHaveLength(1);
    const won = executeAction(exact.match, p1, exact.legalActions[0]);
    expect(won.match.players[0].pawns[3].state).toBe('FINISHED');
    expect(won.match.status).toBe('GAME_OVER');
    expect(won.match.rankings[0]).toBe(p1);
  });
});
