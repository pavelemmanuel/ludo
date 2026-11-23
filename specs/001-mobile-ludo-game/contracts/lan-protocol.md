# Contract: LAN Multiplayer Protocol

**Module**: `src/lan/`

## Discovery (mDNS / Zeroconf + Manual Fallback)

- **Service Type**: `_ludo-lan._tcp` on the local Wi-Fi / hotspot subnet.
- **TXT Record**: `{ lobbyId, roomCode, hostName, rulesetId, playerCount, maxPlayers, port }`.
- **Manual Fallback**: Host displays its local IPv4 + port and `roomCode` so peers can connect directly if multicast/mDNS is restricted.

## Transport & Authority

- **Transport**: Host runs a local WebSocket-over-TCP server; peers connect as clients.
- **Authority**: Host is the single source of truth. Clients send **Intents**; Host validates against `src/engine/` and broadcasts **State Snapshots** + **Events**.

## Client → Host Messages (Intents)

| Message Type | Payload | Validation |
|---|---|---|
| `JOIN_LOBBY` | `{ playerName, preferredColor?, clientId }` | Rejected if lobby full (`4` players) or match already started |
| `RECONNECT` | `{ playerId, clientId, lastTurnNumber }` | Restores peer seat if within grace period |
| `ROLL_INTENT` | `{ playerId }` | Rejected if not active player or `status !== 'ROLL_DICE'` |
| `ACTION_INTENT` | `{ playerId, action: LegalAction }` | Rejected if not active player or action not in `getLegalActions()` |
| `FORFEIT_INTENT` | `{ playerId }` | Triggers `forfeitPlayer(match, playerId)` |
| `PONG` | `{ timestamp }` | Heartbeat response |

## Host → Client Messages (Authoritative Updates)

| Message Type | Payload | Purpose |
|---|---|---|
| `LOBBY_STATE` | `{ lobby: LANLobby }` | Updates connected roster, colors, ruleset, and optional `customRules` before start |
| `MATCH_STATE` | `{ match: Match, events: GameEvent[] }` | Full authoritative state + latest events for animation |
| `ACTION_REJECTED` | `{ reason: string }` | Sent to requesting client on invalid/out-of-turn intent |
| `PLAYER_DISCONNECTED` | `{ playerId, graceEndsAtMs }` | Notifies all peers of temporary disconnect |
| `PLAYER_FORFEITED` | `{ playerId, match: Match }` | Notifies all peers when grace period expires or player quits |
| `HOST_CLOSED` | `{ reason: string }` | Cleanly terminates match if host leaves |
| `PING` | `{ timestamp }` | Heartbeat check |
