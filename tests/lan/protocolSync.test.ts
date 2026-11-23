import { describe, expect, it, vi } from 'vitest';
import { HostServer } from '../../src/lan/hostServer';
import { PeerClient } from '../../src/lan/peerClient';
import { HostToClientMessage } from '../../src/lan/protocol';

describe('LAN Host-Authoritative Protocol Synchronization (US3)', () => {
  it('shares customized settings in the lobby and applies them to the authoritative match', () => {
    const host = new HostServer({
      hostName: 'Host', rulesetId: 'CUSTOM', winMode: 'FULL_RANKING', turnTimeoutSeconds: 0,
      customRules: { safeSquaresEnabled: false, exitRoll: null }, roomCode: 'CSTM',
    });
    const peer = new PeerClient({ clientId: 'guest', roomCode: 'CSTM', directHost: host });
    const messages: HostToClientMessage[] = [];
    peer.onMessage((msg) => messages.push(msg));

    try {
      peer.joinLobby('Guest');
      const customRules = { safeSquaresEnabled: false, exitRoll: null, captureAction: 'IMPRISON_IN_CAMP' } as const;
      host.updateLobbySettings({ customRules: { captureAction: customRules.captureAction }, thirdSixPenaltyEnabled: true });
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
    const host = new HostServer({
      hostName: 'HostTablet',
      rulesetId: 'AFRICAN',
      roomCode: 'LUDO',
      rng: () => 6,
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

    // Host rolls a 6 and exits pawn 0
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
    expect(host.getMatch()!.players[0].pawns[0].state).toBe('TRACK');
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
