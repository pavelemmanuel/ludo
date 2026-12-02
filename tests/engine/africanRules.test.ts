import { describe, expect, it } from 'vitest';
import { createMatch, getLegalActions } from '../../src/engine/moves';
import {
  COLOR_START_OFFSETS,
  FINISHED_PROGRESS,
  getBoardIndex,
  getPawnPathCoordinate,
  HOME_PATH_END_PROGRESS,
  HOME_PATH_START_PROGRESS,
  MAIN_TRACK_LENGTH,
} from '../../src/engine/rulesets';
import { deserializeMatch, serializeMatch } from '../../src/engine/serializer';
import { executeAction, handleTurnTimeout, rollDice, rollWithForcedMove } from '../../src/engine/turn';

describe('African Ludo Ruleset (rules-ci.md)', () => {
  it.each([
    { color: 'RED', opponent: 'GREEN', pivot: [7, 0], entry: [7, 1] },
    { color: 'GREEN', opponent: 'YELLOW', pivot: [0, 7], entry: [1, 7] },
    { color: 'YELLOW', opponent: 'BLUE', pivot: [7, 14], entry: [7, 13] },
    { color: 'BLUE', opponent: 'RED', pivot: [14, 7], entry: [13, 7] },
  ] as const)('$color turns directly into its home lane', ({ color, opponent, pivot, entry }) => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'AFRICAN',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color, type: 'HUMAN' },
        { name: 'Bob', color: opponent, type: 'HUMAN' },
      ],
    });
    const [player, enemy] = match.players;
    const pawn = player.pawns[0];
    pawn.state = 'TRACK';
    pawn.progress = HOME_PATH_START_PROGRESS - 1;
    expect(getPawnPathCoordinate(color, pawn.progress)).toEqual(pivot);
    expect(getPawnPathCoordinate(color, HOME_PATH_START_PROGRESS)).toEqual(entry);
    expect(getBoardIndex(color, HOME_PATH_START_PROGRESS)).toBeNull();

    // The opponent can occupy the skipped square and form a blockade there.
    const skippedSquareProgress = (COLOR_START_OFFSETS[color] - COLOR_START_OFFSETS[opponent]
      + MAIN_TRACK_LENGTH - 1) % MAIN_TRACK_LENGTH;
    for (const blocker of enemy.pawns.slice(0, 2)) {
      blocker.state = 'TRACK';
      blocker.progress = skippedSquareProgress;
    }

    for (const die of [1, 3]) {
      const rolled = rollDice(match, player.id, () => die);
      expect(rolled.legalActions).toHaveLength(1);
      const moved = executeAction(rolled.match, player.id, rolled.legalActions[0]).match;
      expect(moved.players[0].pawns[0]).toMatchObject({
        state: 'HOME_PATH',
        progress: pawn.progress + die,
      });
      expect(moved.players[1].pawns).toEqual(enemy.pawns);
    }
  });

  it('lets a pawn enter its lane and then only move straight to the center on an exact roll', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'AFRICAN',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    const [player, opponent] = match.players;
    const [pawn] = player.pawns;
    Object.assign(pawn, { state: 'TRACK', progress: HOME_PATH_START_PROGRESS - 1 });

    const entryRoll = rollDice(match, player.id, () => 3);
    const entered = executeAction(entryRoll.match, player.id, entryRoll.legalActions[0]).match;
    expect(entered.players[0].pawns[0]).toMatchObject({ state: 'HOME_PATH', progress: FINISHED_PROGRESS - 3 });
    const nextTurn = rollDice(entered, opponent.id, () => 1).match;

    for (const value of [1, 2, 4, 5, 6]) {
      const rolled = rollDice(nextTurn, player.id, () => value);
      expect(rolled.legalActions.some(({ pawnId }) => pawnId === pawn.id)).toBe(false);
      expect(rolled.match.players[0].pawns[0].progress).toBe(FINISHED_PROGRESS - 3);
      if (value === 6) {
        expect(rollDice(rolled.match, player.id, () => 1).legalActions)
          .toContainEqual({ type: 'EXIT_BASE', pawnId: player.pawns[1].id, targetProgress: 0 });
      }
    }

    const finishingRoll = rollDice(nextTurn, player.id, () => 3);
    expect(finishingRoll.legalActions).toEqual([
      { type: 'MOVE_PAWN', pawnId: pawn.id, fromProgress: FINISHED_PROGRESS - 3, toProgress: FINISHED_PROGRESS },
    ]);
    const finished = executeAction(finishingRoll.match, player.id, finishingRoll.legalActions[0]);
    expect(finished.match.players[0].pawns[0]).toMatchObject({ state: 'FINISHED', progress: FINISHED_PROGRESS });
    expect(finished.events.some(({ type }) => type === 'EXTRA_ROLL_GRANTED')).toBe(false);
    expect(finished.match.currentPlayerIndex).toBe(1);

    const six = rollDice(match, player.id, () => 6);
    expect(six.events.filter(({ type }) => type === 'EXTRA_ROLL_GRANTED')).toEqual([
      { type: 'EXTRA_ROLL_GRANTED', playerId: player.id, reason: 'SIX' },
    ]);

    // Older saves could be pending selection of a short move inside the lane.
    const restored = deserializeMatch(serializeMatch({ ...nextTurn, status: 'SELECT_PAWN', diceValue: 1 }));
    expect(restored).toMatchObject({ status: 'ROLL_DICE', diceValue: null, currentPlayerIndex: 1 });
    expect(restored.players[0].pawns[0].progress).toBe(FINISHED_PROGRESS - 3);
  });

  it('imprisons a pawn captured on a star square and passes the turn after a non-six', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'AFRICAN',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // GREEN pawn sits on Star square boardIndex 8 -> for GREEN (offset 13), boardIndex 8 is progress 47
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 47; // (13 + 47) % 52 = 8 (Star square!)
    // RED pawn at progress 5
    match.players[0].pawns[0].state = 'TRACK';
    match.players[0].pawns[0].progress = 5;

    const p1 = match.players[0].id;
    const r = rollDice(match, p1, () => 3);
    const res = executeAction(r.match, p1, r.legalActions[0]);

    const captured = res.match.players[1].pawns[0];
    expect(captured.state).toBe('PRISONER');
    expect(captured.progress).toBe(-1);
    expect(captured.prisonCampOwnerId).toBe(p1);
    expect(res.events.some((e) => e.type === 'EXTRA_ROLL_GRANTED')).toBe(false);
    expect(res.match.currentPlayerIndex).toBe(1);
  });

  it('R-13..17: an enemy blockade blocks passage, landing and exit, and dissolves when one pawn leaves', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'AFRICAN',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // Put a GREEN blockade (2 pawns) on RED's start square (boardIndex 0 -> GREEN progress 39 since (13+39)%52 = 0)
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 39;
    match.players[1].pawns[1].state = 'TRACK';
    match.players[1].pawns[1].progress = 39;
    // RED has a prisoner in GREEN's camp and can release it to base.
    match.players[0].pawns[0].state = 'PRISONER';
    match.players[0].pawns[0].prisonCampOwnerId = match.players[1].id;

    const p1 = match.players[0].id;
    // The blockade prevents a base exit. The prisoner can still return to base.
    Object.assign(match.players[0].pawns[1], { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 1 });
    const six = rollDice(match, p1, () => 6);
    const r = rollDice(six.match, p1, () => 1);
    expect(r.legalActions.map((action) => action.type)).toEqual(['RELEASE_PRISONER']);
    const released = executeAction(r.match, p1, r.legalActions[0]);
    expect(released.match.players[0].pawns[0].state).toBe('BASE');
    expect(released.match.players[1].pawns.slice(0, 2).map((pawn) => pawn.progress)).toEqual([39, 39]);

    // Now test passage blocking: move GREEN blockade to boardIndex 4 (GREEN progress 43) and RED pawn at progress 1 (boardIndex 1)
    match.players[1].pawns[0].progress = 43;
    match.players[1].pawns[1].progress = 43;
    match.players[0].pawns[1].state = 'TRACK';
    match.players[0].pawns[1].progress = 1;

    // RED rolls 5 (1 -> 6 passes through 4) -> blocked!
    const rPass = rollDice(match, p1, () => 5);
    expect(rPass.legalActions).toHaveLength(0);

    // Dissolve blockade by moving one GREEN pawn to progress 44
    match.players[1].pawns[1].progress = 44;
    match.currentPlayerIndex = 0;
    const rAfterDissolve = rollDice(match, p1, () => 3); // 1 -> 4 captures isolated GREEN pawn!
    expect(rAfterDissolve.legalActions).toHaveLength(1);
    const capRes = executeAction(rAfterDissolve.match, p1, rAfterDissolve.legalActions[0]);
    expect(capRes.match.players[1].pawns[0].state).toBe('PRISONER');
  });

  it('blocks crossing an allied stack but allows joining it and moving off on a later roll', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', startingPlayerIndex: 0,
      players: [{ name: 'Alice', color: 'RED', type: 'HUMAN' }, { name: 'Bob', color: 'GREEN', type: 'HUMAN' }],
    });
    const [player, opponent] = match.players;
    const [mover, first, second] = player.pawns;
    Object.assign(mover, { state: 'TRACK', progress: 2 });
    for (const pawn of [first, second]) Object.assign(pawn, { state: 'TRACK', progress: 5 });

    const crossing = rollDice(match, player.id, () => 4);
    expect(crossing.legalActions.some(({ pawnId }) => pawnId === mover.id)).toBe(false);
    expect(() => executeAction(crossing.match, player.id, {
      type: 'MOVE_PAWN', pawnId: mover.id, fromProgress: 2, toProgress: 6,
    })).toThrow('illegal pawn move');

    const entry = rollDice(match, player.id, () => 3);
    const join = entry.legalActions.find((action) => action.pawnId === mover.id)!;
    const joined = executeAction(entry.match, player.id, join).match;
    expect(joined.players[0].pawns.slice(0, 3).map(({ progress }) => progress)).toEqual([5, 5, 5]);

    const nextTurn = rollDice(joined, opponent.id, () => 1).match;
    const rolled = rollDice(nextTurn, player.id, () => 2);
    const leave = rolled.legalActions.find((action) => action.pawnId === mover.id)!;
    const moved = executeAction(rolled.match, player.id, leave).match;
    expect(moved.players[0].pawns.slice(0, 3).map(({ progress }) => progress)).toEqual([7, 5, 5]);
  });

  it('passes the turn when an old saved six is now blocked by an allied stack', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', startingPlayerIndex: 0,
      players: [{ name: 'Alice', color: 'RED', type: 'HUMAN' }, { name: 'Bob', color: 'GREEN', type: 'HUMAN' }],
    });
    const [player, opponent] = match.players;
    const [mover, first, second, finished] = player.pawns;
    Object.assign(mover, { state: 'TRACK', progress: 0 });
    for (const pawn of [first, second]) Object.assign(pawn, { state: 'TRACK', progress: 3 });
    Object.assign(finished, { state: 'FINISHED', progress: FINISHED_PROGRESS });
    for (const pawn of opponent.pawns.slice(0, 2)) Object.assign(pawn, { state: 'TRACK', progress: 47 });

    const oldSave = serializeMatch({ ...match, status: 'SELECT_PAWN', diceValue: 6, consecutiveSixes: 1 })
      .replace(',"blockadesBlockAlliedPassage":true', '');
    const restored = deserializeMatch(oldSave);
    expect(restored.rules.blockadesBlockAlliedPassage).toBe(true);
    expect(restored).toMatchObject({ status: 'ROLL_DICE', currentPlayerIndex: 0, pendingTurn: { dice: [6] } });
    const cancelled = rollDice(restored, player.id, () => 1);
    expect(cancelled.match).toMatchObject({ status: 'ROLL_DICE', diceValue: null, currentPlayerIndex: 1, consecutiveSixes: 0 });
    expect(cancelled.match.players[0].pawns).toEqual(match.players[0].pawns);
  });

  it('R-18..22: a six releases a prisoner to base and a later six lets it exit and capture', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'AFRICAN',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    const p1 = match.players[0].id;
    const p2 = match.players[1].id;

    // RED pawn 0 is imprisoned in GREEN's camp
    match.players[0].pawns[0].state = 'PRISONER';
    match.players[0].pawns[0].prisonCampOwnerId = p2;
    // Single GREEN pawn sits on RED's start square (boardIndex 0 -> GREEN progress 39)
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 39;

    Object.assign(match.players[0].pawns[1], { state: 'TRACK', progress: 10 });
    let rolling = match;
    for (const value of [6, 6, 5]) {
      const rolled = rollDice(rolling, p1, () => value);
      expect(rolled.match.players[0].pawns).toEqual(match.players[0].pawns);
      if (value === 6) {
        expect(rolled.legalActions).toEqual([]);
        expect(rolled.events).toContainEqual({ type: 'EXTRA_ROLL_GRANTED', playerId: p1, reason: 'SIX' });
      }
      rolling = rolled.match;
    }

    const releaseAction = getLegalActions(rolling).find((a) => a.type === 'RELEASE_PRISONER')!;
    const released = executeAction(rolling, p1, releaseAction);
    expect(released.match.players[0].pawns[0]).toMatchObject({ state: 'BASE', progress: -1, prisonCampOwnerId: null });

    const exitAction = getLegalActions(released.match).find((a) => a.type === 'EXIT_BASE' && a.pawnId === releaseAction.pawnId)!;
    const exited = executeAction(released.match, p1, exitAction);
    expect(exited.match.players[0].pawns[0].progress).toBe(0);
    expect(exited.match.players[1].pawns[0].state).toBe('TRACK');
    expect(exited.events.some((event) => event.type === 'PAWN_CAPTURED')).toBe(false);

    const otherMove = getLegalActions(exited.match).find(({ pawnId }) => pawnId === 'red_2')!;
    const finished = executeAction(exited.match, p1, otherMove);
    expect(finished.match.players[1].pawns[0]).toMatchObject({ state: 'PRISONER', prisonCampOwnerId: p1 });
    expect(finished.events).toContainEqual(expect.objectContaining({ type: 'PAWN_CAPTURED', captorPawnId: 'red_1' }));
    expect(finished.match.currentPlayerIndex).toBe(1);
  });

  it('R-11 & R-31: player wins with 4 finished pawns even with 0 captures', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'AFRICAN',
      startingPlayerIndex: 0,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    for (let i = 0; i < 3; i++) {
      match.players[0].pawns[i].state = 'FINISHED';
      match.players[0].pawns[i].progress = FINISHED_PROGRESS;
    }
    match.players[0].pawns[3].state = 'HOME_PATH';
    match.players[0].pawns[3].progress = HOME_PATH_END_PROGRESS;

    const p1 = match.players[0].id;
    const r = rollDice(match, p1, () => 1);
    const res = executeAction(r.match, p1, r.legalActions[0]);
    expect(res.match.status).toBe('GAME_OVER');
    expect(res.match.rankings[0]).toBe(p1);
  });

  it('lets a human play or decline the sole move to the center, including after a save or a timeout', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', startingPlayerIndex: 0,
      players: [{ name: 'Red', color: 'RED', type: 'HUMAN' }, { name: 'Green', color: 'GREEN', type: 'HUMAN' }],
    });
    const { id, pawns } = match.players[0];
    Object.assign(pawns[0], { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 2 });

    const updates = rollWithForcedMove(match, id, () => 2);
    expect(updates).toHaveLength(1);
    const resumed = deserializeMatch(serializeMatch(updates[0].match));
    expect(resumed.status).toBe('SELECT_PAWN');
    const passed = executeAction(resumed, id, { type: 'PASS_TURN' });
    expect(passed.match.currentPlayerIndex).toBe(1);
    expect(passed.match.players[0].pawns).toEqual(pawns);
    expect(handleTurnTimeout(resumed).match.players[0].pawns).toEqual(pawns);
    expect(executeAction(resumed, id, getLegalActions(resumed)[0]).match.players[0].pawns[0].state).toBe('FINISHED');
  });

  it('leaves the opponent on the board when the attacking pawn moves on after landing on it', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', startingPlayerIndex: 0,
      players: [{ name: 'Red', color: 'RED', type: 'HUMAN' }, { name: 'Green', color: 'GREEN', type: 'HUMAN' }],
    });
    const [player, opponent] = match.players;
    Object.assign(player.pawns[0], { state: 'TRACK', progress: 10 });
    Object.assign(opponent.pawns[0], { state: 'TRACK', progress: 3 });

    const six = rollDice(match, player.id, () => 6);
    expect(six.legalActions).toEqual([]);
    const rolled = rollDice(six.match, player.id, () => 3);
    const action = rolled.legalActions.find(({ pawnId }) => pawnId === 'red_1')!;
    const moved = executeAction(rolled.match, player.id, action);
    expect(moved.match.players[0].pawns[0].progress).toBe(16);
    expect(moved.match.players[1].pawns[0].state).toBe('TRACK');
    expect(moved.events.some(({ type }) => type === 'PAWN_CAPTURED')).toBe(false);

    const resumed = deserializeMatch(serializeMatch(moved.match));
    const finished = executeAction(resumed, player.id, getLegalActions(resumed)[0]);
    expect(finished.match.players[0].pawns[0].progress).toBe(19);
    expect(finished.match.players[1].pawns).toEqual(opponent.pawns);
    expect(finished.events.some(({ type }) => type === 'PAWN_CAPTURED')).toBe(false);
  });

  it('undoes all pawn changes when the last die cannot be played', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', startingPlayerIndex: 0,
      players: [{ name: 'Red', color: 'RED', type: 'HUMAN' }, { name: 'Green', color: 'GREEN', type: 'HUMAN' }],
    });
    const [player] = match.players;
    Object.assign(player.pawns[0], { state: 'TRACK', progress: FINISHED_PROGRESS - 7 });
    const six = rollDice(match, player.id, () => 6);
    const two = rollDice(six.match, player.id, () => 2);
    const action = two.legalActions.find(({ pawnId }) => pawnId === 'red_1')!;
    const cancelled = executeAction(two.match, player.id, action);
    expect(cancelled.events).toEqual([{ type: 'TURN_CANCELLED' }, { type: 'TURN_ENDED', nextPlayerId: match.players[1].id }]);
    expect(cancelled.match.currentPlayerIndex).toBe(1);
    expect(cancelled.match.pendingTurn).toBeUndefined();
    expect(cancelled.match.players).toEqual(match.players);
  });


  it.each([false, true])('applies the third-six penalty only when enabled (%s)', (thirdSixPenaltyEnabled) => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE', rulesetId: 'AFRICAN', startingPlayerIndex: 0, thirdSixPenaltyEnabled,
      players: [{ name: 'Red', color: 'RED', type: 'HUMAN' }, { name: 'Green', color: 'GREEN', type: 'HUMAN' }],
    });
    const [player] = match.players;
    const first = rollDice(match, player.id, () => 6);
    const second = rollDice(first.match, player.id, () => 6);
    const third = rollDice(second.match, player.id, () => 6);
    expect(third.match.players).toEqual(match.players);
    expect(third.events[0]).toMatchObject({ type: 'DICE_ROLLED', cancelledByThirdSix: thirdSixPenaltyEnabled });
    if (thirdSixPenaltyEnabled) {
      expect(third.match.currentPlayerIndex).toBe(1);
      expect(third.match.pendingTurn).toBeUndefined();
    } else {
      const fourth = rollDice(third.match, player.id, () => 6);
      expect(fourth.match.pendingTurn?.dice).toEqual([6, 6, 6, 6]);
      expect(fourth.match.status).toBe('ROLL_DICE');
    }
  });

});
