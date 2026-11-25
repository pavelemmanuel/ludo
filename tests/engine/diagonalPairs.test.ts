import { describe, expect, it } from 'vitest';
import { createMatch, getLegalActions, hasColorBlockadeAt } from '../../src/engine/moves';
import { BASE_SLOT_COORDS, FINISHED_PROGRESS, getPawnBaseCoordinate } from '../../src/engine/rulesets';
import { deserializeMatch, serializeMatch } from '../../src/engine/serializer';
import { executeAction, rollDice } from '../../src/engine/turn';
import type { RulesetId } from '../../src/engine/types';

const players = [{ name: 'Alice', color: 'RED', type: 'HUMAN' }, { name: 'Bob', color: 'GREEN', type: 'HUMAN' }] as const;
const createDuel = (rulesetId: RulesetId = 'STANDARD') => createMatch({
  playMode: 'SINGLE_DEVICE', rulesetId, seatMode: 'DIAGONAL_PAIRS', startingPlayerIndex: 0, players: [...players],
});

describe('two-color duel', () => {
  it('assigns diagonal pairs with four pawns per base and can exit from either color', () => {
    const match = createDuel();
    expect(match.rules).toMatchObject({ maxPlayers: 2, pawnsPerPlayer: 8 });
    expect(match.players.map((player) => player.pawns.map((pawn) => pawn.color))).toEqual([
      [...Array(4).fill('RED'), ...Array(4).fill('YELLOW')],
      [...Array(4).fill('GREEN'), ...Array(4).fill('BLUE')],
    ]);
    const [player] = match.players;
    expect(player.pawns.slice(4).map((pawn) => getPawnBaseCoordinate(player, pawn))).toEqual(BASE_SLOT_COORDS.YELLOW);
    const six = rollDice(match, player.id, () => 6);
    expect(six.legalActions).toHaveLength(8);
    const yellowExit = six.legalActions.find(({ pawnId }) => pawnId === 'yellow_1')!;
    const result = executeAction(six.match, player.id, yellowExit);
    expect(result.events).toContainEqual({ type: 'PAWN_EXITED', pawnId: 'yellow_1', boardIndex: 26 });
    expect(deserializeMatch(serializeMatch(result.match))).toEqual(result.match);
  });

  it('rejects a third player', () => {
    expect(() => createMatch({ playMode: 'SINGLE_DEVICE', rulesetId: 'STANDARD', seatMode: 'DIAGONAL_PAIRS',
      players: [...players, { name: 'Charlie', color: 'BLUE', type: 'HUMAN' }],
    })).toThrow('exactly two players');
  });

  it('uses the pawn’s own route, captures by owner, and passes the turn to the second player', () => {
    const match = createDuel('AFRICAN');
    const [player, opponent] = match.players;
    const red = player.pawns[0];
    const yellow = player.pawns[4];
    const blue = opponent.pawns[4];
    Object.assign(red, { state: 'TRACK', progress: 28 });
    Object.assign(yellow, { state: 'TRACK', progress: 0 });
    Object.assign(blue, { state: 'TRACK', progress: 41 });
    const rolled = rollDice(match, player.id, () => 2);
    const move = rolled.legalActions.find(({ pawnId }) => pawnId === yellow.id)!;
    const result = executeAction(rolled.match, player.id, move).match;
    expect(result.players[0].pawns[4]).toMatchObject({ state: 'TRACK', progress: 2 });
    expect(result.players[0].pawns[0]).toMatchObject({ state: 'TRACK', progress: 28 });
    expect(result.players[1].pawns[4]).toMatchObject({ state: 'PRISONER', prisonCampOwnerId: player.id });
    expect(result.currentPlayerIndex).toBe(1);
    expect(hasColorBlockadeAt(result, 28, 'RED')).toBe(false);
  });

  it('protects an opponent’s secondary start against blockades', () => {
    const match = createDuel('AFRICAN');
    const [player] = match.players;
    Object.assign(player.pawns[4], { state: 'TRACK', progress: 11 });
    Object.assign(player.pawns[5], { state: 'TRACK', progress: 13 });
    const rolled = rollDice(match, player.id, () => 2);
    expect(rolled.legalActions.some(({ pawnId }) => pawnId === 'yellow_1')).toBe(false);
  });

  it('requires all eight pawns to reach the center', () => {
    const match = createDuel();
    const [player] = match.players;
    for (const pawn of player.pawns.slice(0, 3)) Object.assign(pawn, { state: 'FINISHED', progress: FINISHED_PROGRESS });
    Object.assign(player.pawns[3], { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 1 });
    const finishColor = rollDice(match, player.id, () => 1);
    const halfway = executeAction(finishColor.match, player.id, finishColor.legalActions[0]).match;
    expect(halfway.players[0].hasFinished).toBe(false);
    for (const pawn of halfway.players[0].pawns.slice(4, 7)) Object.assign(pawn, { state: 'FINISHED', progress: FINISHED_PROGRESS });
    Object.assign(halfway.players[0].pawns[7], { state: 'HOME_PATH', progress: FINISHED_PROGRESS - 1 });
    const finishDuel = rollDice(halfway, player.id, () => 1).match;
    expect(executeAction(finishDuel, player.id, getLegalActions(finishDuel)[0]).match).toMatchObject({
      status: 'GAME_OVER', rankings: [player.id],
    });
  });
});
