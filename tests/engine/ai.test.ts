import { describe, expect, it } from 'vitest';
import { createMatch } from '../../src/engine/moves';
import { rollDice } from '../../src/engine/turn';
import { chooseAIAction } from '../../src/engine/ai';
import { deserializeMatch, serializeMatch } from '../../src/engine/serializer';

describe('AI Move Selection & Match Persistence (US5)', () => {
  it('AI_EASY, AI_NORMAL, and AI_HARD always choose a valid legal action and prioritize captures in Normal/Hard', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'CUSTOM_PRISON',
      startingPlayerIndex: 0,
      players: [
        { name: 'Bot', color: 'RED', type: 'AI_HARD' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    // RED has pawn 0 at progress 2 and pawn 1 at progress 10; GREEN has an isolated pawn at boardIndex 5 (GREEN progress 44)
    match.players[0].pawns[0].state = 'TRACK';
    match.players[0].pawns[0].progress = 2;
    match.players[0].pawns[1].state = 'TRACK';
    match.players[0].pawns[1].progress = 10;
    match.players[1].pawns[0].state = 'TRACK';
    match.players[1].pawns[0].progress = 44; // (13 + 44) % 52 = 5

    const rolled = rollDice(match, match.players[0].id, () => 3);
    expect(rolled.legalActions).toHaveLength(2);

    const easyChoice = chooseAIAction(rolled.match, rolled.legalActions, 'AI_EASY');
    expect(rolled.legalActions).toContainEqual(easyChoice);

    const normalChoice = chooseAIAction(rolled.match, rolled.legalActions, 'AI_NORMAL');
    expect(normalChoice.pawnId).toBe(match.players[0].pawns[0].id);

    const hardChoice = chooseAIAction(rolled.match, rolled.legalActions, 'AI_HARD');
    expect(hardChoice.pawnId).toBe(match.players[0].pawns[0].id);
  });

  it('serializeMatch and deserializeMatch preserve 100% of Match state including prison camps and consecutiveSixes', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'CUSTOM_PRISON',
      startingPlayerIndex: 1,
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'AI_NORMAL' },
      ],
    });
    match.consecutiveSixes = 2;
    match.players[0].pawns[1].state = 'PRISONER';
    match.players[0].pawns[1].prisonCampOwnerId = match.players[1].id;
    Object.assign(match.players[0].pawns[2], { state: 'HOME_PATH', progress: 51 });

    const raw = serializeMatch(match);
    const restored = deserializeMatch(raw);
    expect(restored).toEqual(match);
  });

  it('migrates saved pawns at the old turn, in the home lane, and at the finish', () => {
    const match = createMatch({
      playMode: 'SINGLE_DEVICE',
      rulesetId: 'STANDARD',
      players: [
        { name: 'Alice', color: 'RED', type: 'HUMAN' },
        { name: 'Bob', color: 'GREEN', type: 'HUMAN' },
      ],
    });
    const [pivot, skipped, lane, finished] = match.players[0].pawns;
    Object.assign(pivot, { state: 'TRACK', progress: 50 });
    Object.assign(skipped, { state: 'TRACK', progress: 51 });
    Object.assign(lane, { state: 'HOME_PATH', progress: 55 });
    Object.assign(finished, { state: 'FINISHED', progress: 57 });

    const restored = deserializeMatch(JSON.stringify(match));
    expect(restored.players[0].pawns).toMatchObject([
      { state: 'TRACK', progress: 50 },
      { state: 'HOME_PATH', progress: 51 },
      { state: 'HOME_PATH', progress: 54 },
      { state: 'FINISHED', progress: 56 },
    ]);
    expect(deserializeMatch(serializeMatch(restored))).toEqual(restored);
  });
});
