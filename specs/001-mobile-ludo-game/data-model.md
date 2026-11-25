# Data Model: Mobile Ludo Game

**Feature**: `001-mobile-ludo-game` | **Date**: 2026-11-22

## Enumerations

- **`RulesetId`**: `'STANDARD' | 'AFRICAN' | 'CUSTOM'`
- **`PlayMode`**: `'SINGLE_DEVICE' | 'LAN'`
- **`WinMode`**: `'CLASSIC' | 'FULL_RANKING'`
- **`PlayerColor`**: `'RED' | 'GREEN' | 'YELLOW' | 'BLUE'`
  - Fixed main-track start offsets (spaced by 13): `RED: 0`, `GREEN: 13`, `YELLOW: 26`, `BLUE: 39`.
- **`PlayerType`**: `'HUMAN' | 'AI_EASY' | 'AI_NORMAL' | 'AI_HARD'`
- **`PawnState`**: `'BASE' | 'TRACK' | 'PRISONER' | 'HOME_PATH' | 'FINISHED'`
- **`GameStatus`**:
  - `'WAITING'` | `'INITIALIZING'` | `'ROLL_DICE'` | `'SELECT_PAWN'` | `'MOVING'` | `'RESOLVE_MOVE'` | `'RESOLVE_TURN'` | `'NEXT_PLAYER'` | `'PAUSED'` | `'GAME_OVER'`

## Entities

### 1. `RulesetConfig`
Centralized configuration shared by Standard, African, and Custom Ludo. Custom Ludo starts with the Standard rules and applies the host's selected options. Saved matches retain the effective configuration. Legacy `CUSTOM_PRISON` saves load as `AFRICAN`.

| Field | Type | Standard (`STANDARD`) | African Ludo (`AFRICAN`) |
|---|---|---|---|
| `rulesetId` | `RulesetId` | `'STANDARD'` | `'AFRICAN'` |
| `maxPlayers` | `number` | `4` | `4` |
| `pawnsPerPlayer` | `number` | `4` | `4` |
| `diceFaces` | `number` | `6` | `6` |
| `exitRoll` | `number \| null` | `6` | `6` |
| `safeSquaresEnabled` | `boolean` | `true` (8 squares: 4 starts + 4 stars) | `false` (no protected squares) |
| `blockadesEnabled` | `boolean` | `false` | `true` (2+ allied pawns on main track) |
| `blockadesBlockAlliedPassage` | `boolean` | `false` | `true` (allies can land on the stack) |
| `captureAction` | `'RETURN_TO_BASE' \| 'IMPRISON_IN_CAMP' \| 'NONE'` | `'RETURN_TO_BASE'` | `'IMPRISON_IN_CAMP'` |
| `extraRollOnSix` | `boolean` | `true` | `true` |
| `extraRollOnCapture` | `boolean` | `true` | `false` |
| `extraRollOnFinish` | `boolean` | `true` | `false` |
| `maxConsecutiveSixes` | `number` | `3` (3rd cancelled, turn ends) | `3` (3rd cancelled, turn ends) |
| `exactFinishRequired` | `boolean` | `true` | `true` |
| `directFinishFromLane` | `boolean` | `false` | `true` |
| `turnTimeoutSeconds` | `number \| null` | `null` (Single-Device) / `30` (LAN) | `null` (Single-Device) / `30` (LAN) |

Custom Ludo can toggle `directFinishFromLane`. When enabled, a pawn already in its lane requires an exact roll to reach the center in one move, regardless of `exactFinishRequired`.

### 2. `Match`
Top-level authoritative game state.

| Field | Type | Constraints / Notes |
|---|---|---|
| `gameId` | `string` | Unique match identifier (UUID) |
| `playMode` | `PlayMode` | `'SINGLE_DEVICE'` or `'LAN'` |
| `winMode` | `WinMode` | `'CLASSIC'` (default) or `'FULL_RANKING'` |
| `rules` | `RulesetConfig` | Active ruleset configuration |
| `status` | `GameStatus` | Current state-machine phase |
| `players` | `Player[]` | 2 to 4 players in fixed turn order |
| `currentPlayerIndex` | `number` | Index into `players` (`0 <= idx < players.length`) |
| `diceValue` | `number \| null` | `1..6` when rolled, `null` before roll |
| `consecutiveSixes` | `number` | `0..3`; resets on non-6 or end of turn |
| `turnNumber` | `number` | Starts at `1`, increments each turn |
| `rankings` | `string[]` | Ordered list of `playerId`s who finished (or `winnerId`) |
| `turnDeadlineMs` | `number \| null` | Epoch ms deadline when turn timer is active |

### 3. `Player`
Represents a human (local or LAN peer) or AI participant.

| Field | Type | Constraints / Notes |
|---|---|---|
| `id` | `string` | Unique player ID |
| `name` | `string` | Non-empty display name (1–24 chars) |
| `color` | `PlayerColor` | Unique within a `Match` |
| `type` | `PlayerType` | `'HUMAN'` or AI difficulty (Single-Device only) |
| `hasFinished` | `boolean` | `true` when all 4 pawns are `FINISHED` |
| `forfeited` | `boolean` | `true` if player abandoned or timed out of LAN grace period |
| `connected` | `boolean` | LAN connection status (`true` in Single-Device) |
| `pawns` | `Pawn[]` | Exactly 4 pawns belonging to this player |

### 4. `Pawn`
Represents one of a player's 4 game pieces.

| Field | Type | Constraints / Notes |
|---|---|---|
| `id` | `string` | Unique ID (e.g., `'red_1'`) |
| `ownerId` | `string` | References `Player.id` |
| `color` | `PlayerColor` | Matches owner's color |
| `state` | `PawnState` | `'BASE' \| 'TRACK' \| 'PRISONER' \| 'HOME_PATH' \| 'FINISHED'` |
| `progress` | `number` | `-1` (`BASE` or `PRISONER`), `0..50` (`TRACK`), `51..55` (`HOME_PATH`), `56` (`FINISHED`) |
| `prisonCampOwnerId` | `string \| null` | Non-null only when `state === 'PRISONER'` (identifies captor's camp) |

**Position Mapping**:
- Main-track index (when `state === 'TRACK'`): `boardIndex = (startOffset[color] + progress) % 52`.
- Protected main-track indices in `STANDARD` mode: `{0, 8, 13, 21, 26, 34, 39, 47}` (4 start squares + 4 star squares).
- Blockade check when `blockadesEnabled` is true: a main-track `boardIndex` has a blockade for `color` if `count(pawns at boardIndex with pawn.color === color) >= 2`.

### 5. `LANLobby`
Metadata advertised on the local network before a LAN match starts.

| Field | Type | Constraints / Notes |
|---|---|---|
| `lobbyId` | `string` | Unique lobby ID |
| `roomCode` | `string` | 4–6 character alphanumeric code for manual join |
| `hostName` | `string` | Host display name |
| `hostAddress` | `string` | Local IPv4 address and port (e.g., `192.168.1.42:8765`) |
| `rulesetId` | `RulesetId` | `'STANDARD'`, `'AFRICAN'`, or `'CUSTOM'` |
| `winMode` | `WinMode` | `'CLASSIC'` or `'FULL_RANKING'` |
| `turnTimeoutSeconds` | `number` | Default `30`, configurable by host |
| `players` | `LobbyPlayer[]` | 1 to 4 connected players with chosen colors |
| `started` | `boolean` | `true` once host starts the match |
