# Contract: Pure Game Engine API

**Module**: `src/engine/`

The engine is a pure TypeScript module. Every state-mutating function returns a new `Match` state and an ordered list of `GameEvent`s (used by the UI for animations and by the LAN host for broadcasting).

## Core Types

- **`LegalAction`**:
  - `{ type: 'EXIT_BASE'; pawnId: string; targetProgress: 0 }`
  - `{ type: 'RELEASE_PRISONER'; pawnId: string; fromCampPlayerId: string; targetProgress: 0 }`
  - `{ type: 'MOVE_PAWN'; pawnId: string; fromProgress: number; toProgress: number }`
- **`GameEvent`**:
  - `DICE_ROLLED { playerId, value, cancelledByThirdSix }`
  - `PAWN_EXITED { pawnId, boardIndex }`
  - `PAWN_RELEASED { pawnId, fromCampPlayerId, boardIndex }`
  - `PAWN_MOVED { pawnId, fromProgress, toProgress }`
  - `PAWN_CAPTURED { captorPawnId, capturedPawnId, outcome: 'BASE' | 'PRISON', prisonCampOwnerId? }`
  - `BLOCKADE_FORMED { color, boardIndex }` / `BLOCKADE_DISSOLVED { color, boardIndex }`
  - `PAWN_FINISHED { pawnId }`
  - `EXTRA_ROLL_GRANTED { playerId, reason: 'SIX' | 'CAPTURE' | 'FINISH' }`
  - `TURN_ENDED { nextPlayerId }`
  - `PLAYER_FORFEITED { playerId }`
  - `MATCH_WON { winnerId, rankings }`

## Functions

1. `createMatch(params: { playMode, rulesetId, winMode?, turnTimeoutSeconds?, players: PlayerSetup[] }): Match`
   - Validates 2–4 players, unique colors, at least 1 human in Single-Device.
   - Places all pawns in `BASE` (`progress = -1`), selects random starting player, sets `status = 'ROLL_DICE'`.
2. `rollDice(match: Match, playerId: string, rng?: () => number): { match: Match; events: GameEvent[]; legalActions: LegalAction[] }`
   - Rejects if `match.status !== 'ROLL_DICE'` or `playerId !== currentPlayer.id`.
   - Increments `consecutiveSixes` if `value === 6` (resets otherwise).
   - If `consecutiveSixes === 3`: cancels 3rd 6, emits `DICE_ROLLED(cancelledByThirdSix: true)` + `TURN_ENDED`, advances to next active player.
   - Otherwise computes `getLegalActions(match)`; if 0 legal actions, resolves turn (grants extra roll if `value === 6`, else advances to next player).
3. `getLegalActions(match: Match): LegalAction[]`
   - Evaluates `EXIT_BASE`, `RELEASE_PRISONER` (when prisons are enabled), and `MOVE_PAWN` against `RulesetConfig` (blockades, start-square blockades, exact finish).
4. `executeAction(match: Match, playerId: string, action: LegalAction): { match: Match; events: GameEvent[] }`
   - Validates `match.status === 'SELECT_PAWN'`, `playerId === currentPlayer.id`, and `action` is in `getLegalActions(match)`.
   - Atomically updates pawn state/progress, resolves captures (`BASE` vs. `PRISONER`), checks immediate victory (`4` finished pawns), and grants at most **one** extra roll (`SIX`, `CAPTURE`, or `FINISH`) if match is not over.
5. `forfeitPlayer(match: Match, playerId: string): { match: Match; events: GameEvent[] }`
   - Marks player `forfeited = true`, removes their non-finished pawns from the board, preserves their Prison Camp when prisons are enabled, and checks if only 1 active player remains (immediate win).
6. `handleTurnTimeout(match: Match): { match: Match; events: GameEvent[] }`
   - Deterministic timeout policy: if waiting to roll, forfeits turn to next player; if waiting to select a pawn with 1 legal action, auto-executes it; otherwise forfeits roll/turn.
7. `chooseAIAction(match: Match, legalActions: LegalAction[], difficulty: 'AI_EASY' | 'AI_NORMAL' | 'AI_HARD'): LegalAction`
   - Selects a legal move using only visible `Match` state (never peeks at future rolls).
8. `serializeMatch(match: Match): string` / `deserializeMatch(raw: string): Match`
