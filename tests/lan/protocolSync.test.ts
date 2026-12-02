import { describe, expect, it, vi } from 'vitest';
import { HostServer } from '../../src/lan/hostServer';
import { PeerClient } from '../../src/lan/peerClient';
import { HostToClientMessage } from '../../src/lan/protocol';

describe('LAN Host-Authoritative Protocol Synchronization (US3)', () => {
  it('limits the diagonal duel to two LAN seats and shares both color pairs', () => {
    const host = new HostServer({ hostName: 'Host', rulesetId: 'STANDARD', seatMode: 'DIAGONAL_PAIRS', roomCode: 'DUEL' });
    const guest = new PeerClient({ clientId: 'guest', roomCode: 'DUEL', directHost: host });
    const third = new PeerClient({ clientId: 'third', roomCode: 'DUEL', directHost: host });
    const messages: HostToClientMessage[] = [];
    third.onMessage((message) => messages.push(message));
    try {
      guest.joinLobby('Guest', 'YELLOW');
      third.joinLobby('Third');
      expect(messages.at(-1)).toMatchObject({ type: 'ACTION_REJECTED', reason: 'Lobby is full (2/2 players).' });
      expect(host.getLobby().players.map(({ color }) => color)).toEqual(['RED', 'GREEN']);
      const match = host.startMatch();
      expect(match.seatMode).toBe('DIAGONAL_PAIRS');
      expect(match.players.map(({ pawns }) => [...new Set(pawns.map(({ color }) => color))])).toEqual([['RED', 'YELLOW'], ['GREEN', 'BLUE']]);
    } finally {
      third.disconnect();
      guest.disconnect();
      host.close();
    }
  });

  it('broadcasts the roll before the forced move without waiting for a pawn tap', () => {
    const rolls = [6, 2];
    const host = new HostServer({ hostName: 'Host', rulesetId: 'STANDARD', roomCode: 'AUTO', rng: () => rolls.shift()! });
    const peer = new PeerClient({ clientId: 'guest', roomCode: 'AUTO', directHost: host });
    const messages: HostToClientMessage[] = [];
    peer.onMessage((message) => messages.push(message));

    try {
      peer.joinLobby('Guest');
      host.startMatch();
      const rollIntent = { type: 'ROLL_INTENT', roomCode: 'AUTO', playerId: 'player_host' } as const;
      host.handleClientMessage(rollIntent);
      expect(host.getMatch()?.status).toBe('SELECT_PAWN');
      host.handleClientMessage({
        type: 'ACTION_INTENT', roomCode: 'AUTO', playerId: 'player_host',
        action: { type: 'EXIT_BASE', pawnId: 'red_1', targetProgress: 0 },
      });
      const before = messages.length;
      host.handleClientMessage(rollIntent);
      expect(messages.slice(before)).toMatchObject([
        { type: 'MATCH_STATE', match: { status: 'SELECT_PAWN', diceValue: 2 }, events: [{ type: 'DICE_ROLLED', value: 2 }] },
        { type: 'MATCH_STATE', match: { status: 'ROLL_DICE', currentPlayerIndex: 1 }, events: [
          { type: 'PAWN_MOVED', pawnId: 'red_1', fromProgress: 0, toProgress: 2 }, { type: 'TURN_ENDED' },
        ] },
      ]);
      expect(host.getMatch()?.players[0].pawns[0].progress).toBe(2);
    } finally {
      peer.disconnect();
      host.close();
    }
  });

  it('shares customized settings in the lobby and applies them to the authoritative match', () => {
    const host = new HostServer({
      hostName: 'Host', rulesetId: 'CUSTOM', winMode: 'FULL_RANKING', turnTimeoutSeconds: 0,
      customRules: { safeSquaresEnabled: false, exitRoll: null, extraRollOnFinish: false }, roomCode: 'CSTM',
    });
    const peer = new PeerClient({ clientId: 'guest', roomCode: 'CSTM', directHost: host });
    const messages: HostToClientMessage[] = [];
    peer.onMessage((msg) => messages.push(msg));

    try {
      peer.joinLobby('Guest');
      const customRules = { safeSquaresEnabled: false, exitRoll: null, captureAction: 'IMPRISON_IN_CAMP', directFinishFromLane: true, extraRollOnFinish: false } as const;
      host.updateLobbySettings({
        customRules: { captureAction: customRules.captureAction, directFinishFromLane: true },
        thirdSixPenaltyEnabled: true,
      });
      expect(messages.at(-1)).toMatchObject({ type: 'LOBBY_STATE', lobby: { customRules } });
      host.startMatch();
      expect(messages.at(-1)).toMatchObject({
        type: 'MATCH_STATE', match: { winMode: 'FULL_RANKING', rules: {
          rulesetId: 'CUSTOM', ...customRules, thirdSixPenaltyEnabled: true, turnTimeoutSeconds: null,
        } },
      });
    } finally {
      peer.disconnect();
      host.close();
    }
  });

  it('synchronizes lobby joins, authoritative dice rolls, pawn moves, and rejects out-of-turn intents', () => {
    const rolls = [6, 3];
    const host = new HostServer({
      hostName: 'HostTablet',
      rulesetId: 'AFRICAN',
      roomCode: 'LUDO',
      rng: () => rolls.shift()!,
    });

    const peerMessages: HostToClientMessage[] = [];
    const peer = new PeerClient({
      clientId: 'peer_phone',
      roomCode: 'LUDO',
      directHost: host,
    });
    peer.onMessage((msg) => peerMessages.push(msg));

    // Peer joins lobby
    peer.joinLobby('PhonePlayer');
    expect(host.getLobby().players).toHaveLength(2);
    expect(host.getLobby().players[1].id).toBe('peer_phone');
    expect(host.getLobby().players[1].color).toBe('YELLOW');

    expect(host.getLobby().thirdSixPenaltyEnabled).toBe(false);
    host.updateLobbySettings({ thirdSixPenaltyEnabled: true });
    expect(peerMessages.at(-1)).toMatchObject({
      type: 'LOBBY_STATE',
      lobby: { thirdSixPenaltyEnabled: true },
    });

    // Start match -> currentPlayerIndex is 0 ('player_host')
    const startingMatch = host.startMatch();
    expect(startingMatch.players.map(({ color }) => color)).toEqual(['RED', 'YELLOW']);
    expect(peerMessages.at(-1)).toMatchObject({
      type: 'MATCH_STATE',
      match: { rules: { thirdSixPenaltyEnabled: true } },
    });

    // Out-of-turn roll intent from peer_phone is rejected by Host!
    peer.sendRollIntent();
    const rejection = peerMessages.find((m) => m.type === 'ACTION_REJECTED');
    expect(rejection).toBeDefined();

    // The host collects both dice before exiting pawn 0.
    host.handleClientMessage({
      type: 'ROLL_INTENT',
      roomCode: 'LUDO',
      playerId: 'player_host',
    });
    expect(host.getMatch()).toMatchObject({ status: 'ROLL_DICE', pendingTurn: { dice: [6] } });
    host.handleClientMessage({
      type: 'ROLL_INTENT',
      roomCode: 'LUDO',
      playerId: 'player_host',
    });
    const latestMatch = host.getMatch()!;
    expect(latestMatch.diceValue).toBe(6);
    expect(latestMatch.status).toBe('SELECT_PAWN');

    host.handleClientMessage({
      type: 'ACTION_INTENT',
      roomCode: 'LUDO',
      playerId: 'player_host',
      action: {
        type: 'EXIT_BASE',
        pawnId: 'red_1',
        targetProgress: 0,
      },
    });
    expect(host.getMatch()).toMatchObject({ status: 'SELECT_PAWN', diceValue: 3 });
    expect(host.getMatch()!.players[0].pawns[0].state).toBe('TRACK');
    host.handleClientMessage({
      type: 'ACTION_INTENT',
      roomCode: 'LUDO',
      playerId: 'player_host',
      action: { type: 'MOVE_PAWN', pawnId: 'red_1', fromProgress: 0, toProgress: 3 },
    });
    expect(peerMessages.at(-1)).toMatchObject({
      type: 'MATCH_STATE',
      match: { status: 'ROLL_DICE', currentPlayerIndex: 1 },
      events: [{ type: 'PAWN_MOVED', toProgress: 3 }, { type: 'TURN_ENDED' }],
    });
    host.close();
    peer.disconnect();
  });

  it('pairs the host with the opposite color if a two-player guest requests an adjacent color', () => {
    const host = new HostServer({ hostName: 'Host', rulesetId: 'STANDARD', roomCode: 'PAIR' });
    const peer = new PeerClient({ clientId: 'guest', roomCode: 'PAIR', directHost: host });
    try {
      peer.joinLobby('Guest', 'GREEN');
      expect(host.getLobby().players[1].color).toBe('GREEN');
      expect(host.startMatch().players.map(({ color }) => color)).toEqual(['RED', 'YELLOW']);
    } finally {
      peer.disconnect();
      host.close();
    }
  });

  it('allows peer reconnection within grace period and forfeits peer (preserving Prison Camp) if grace period expires', () => {
    vi.useFakeTimers();
    const host = new HostServer({
      hostName: 'Host',
      rulesetId: 'AFRICAN',
      roomCode: 'PRIS',
      gracePeriodMs: 5000,
    });
    const peer1 = new PeerClient({
      clientId: 'peer_1',
      roomCode: 'PRIS',
      directHost: host,
    });
    const peer2 = new PeerClient({
      clientId: 'peer_2',
      roomCode: 'PRIS',
      directHost: host,
    });
    peer1.joinLobby('Bob');
    peer2.joinLobby('Charlie');
    host.startMatch();

    // Put Host's pawn_0 in peer_1's Prison Camp
    const m = host.getMatch()!;
    m.players[0].pawns[0].state = 'PRISONER';
    m.players[0].pawns[0].prisonCampOwnerId = 'peer_1';

    // Peer 1 disconnects -> reconnects before 5000ms -> not forfeited
    host.notifyPeerDisconnected('peer_1');
    vi.advanceTimersByTime(2000);
    peer1.reconnect(1);
    vi.advanceTimersByTime(4000);
    expect(host.getMatch()!.players[1].forfeited).toBe(false);

    // Peer 1 disconnects again -> does not reconnect within 5000ms -> forfeited, Prison Camp preserved!
    host.notifyPeerDisconnected('peer_1');
    vi.advanceTimersByTime(5100);
    expect(host.getMatch()!.players[1].forfeited).toBe(true);
    expect(host.getMatch()!.players[0].pawns[0].state).toBe('PRISONER');
    expect(host.getMatch()!.players[0].pawns[0].prisonCampOwnerId).toBe('peer_1');

    host.close();
    peer1.disconnect();
    peer2.disconnect();
    vi.useRealTimers();
  });
});
