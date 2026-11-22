---

description: "Actionable, dependency-ordered task list for Mobile Ludo Game (Single-Device & LAN)"
---

# Tasks: Mobile Ludo Game (Single-Device & LAN)

**Input**: Design documents from `/specs/001-mobile-ludo-game/`  
**Prerequisites**: [plan.md](file:///home/pavel/luma/ludo/specs/001-mobile-ludo-game/plan.md), [spec.md](file:///home/pavel/luma/ludo/specs/001-mobile-ludo-game/spec.md), [research.md](file:///home/pavel/luma/ludo/specs/001-mobile-ludo-game/research.md), [data-model.md](file:///home/pavel/luma/ludo/specs/001-mobile-ludo-game/data-model.md), [contracts/](file:///home/pavel/luma/ludo/specs/001-mobile-ludo-game/contracts/engine-api.md)

**Tests**: Included per Constitution Principle V (Test-First Rules & Sync Verification — NON-NEGOTIABLE). Write unit/protocol tests first and verify they fail before implementing.

**Organization**: Tasks are grouped by user story (US1–US5) to enable independent implementation and testing of each increment.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`, `[US4]`, `[US5]`)
- Exact file paths are included in every task description.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the Expo/React Native TypeScript project, test runner, and platform permissions.

- [X] T001 Create project directory structure (`src/engine/`, `src/lan/`, `src/storage/`, `src/i18n/`, `src/ui/`, `tests/engine/`, `tests/lan/`) per `plan.md`
- [X] T002 Initialize Expo TypeScript project (`package.json`, `tsconfig.json` strict mode, `app.json`) with `react-native`, `expo-dev-client`, `react-native-reanimated`, `react-native-svg`, `@react-native-async-storage/async-storage`, `react-native-zeroconf`, `react-native-tcp-socket`, and `vitest`
- [X] T003 [P] Configure Vitest (`vitest.config.ts`) and TypeScript lint/typecheck scripts in `package.json`
- [X] T004 [P] Configure iOS (`NSLocalNetworkUsageDescription`, `NSBonjourServices: _ludo-lan._tcp`) and Android (`INTERNET`, `ACCESS_WIFI_STATE`, `ACCESS_NETWORK_STATE`, `CHANGE_WIFI_MULTICAST_STATE`) permissions in `app.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared engine types, ruleset presets, theme tokens, and localization scaffolding required by all stories.

**⚠️ CRITICAL**: No user story implementation can begin until this phase is complete.

- [X] T005 Define core enumerations and interfaces (`RulesetConfig`, `Match`, `Player`, `Pawn`, `LegalAction`, `GameEvent`, `LANLobby`) in `src/engine/types.ts` citing `data-model.md` (`Match.players`, `Match.currentPlayerIndex`, `Match.diceValue`, `Match.consecutiveSixes`, `Match.turnNumber`, `Player.name`, `Player.color`, `Player.pawns`, `Pawn.state`, `Pawn.progress`, `Pawn.prisonCampOwnerId`, `RulesetConfig.*`, `LANLobby.roomCode`, `LANLobby.players`, `LANLobby.turnTimeoutSeconds`)
- [X] T006 [P] Define `STANDARD_RULESET` and `CUSTOM_PRISON_RULESET` presets, color start offsets (`RED: 0`, `GREEN: 13`, `YELLOW: 26`, `BLUE: 39`), and protected star/start indices in `src/engine/rulesets.ts` citing `data-model.md` (`RulesetConfig.*`)
- [X] T007 [P] Create EN and FR translation dictionaries (`home`, `setup`, `lobby`, `game`, `rules`, `errors`) in `src/i18n/translations.ts`
- [X] T008 [P] Create responsive theme tokens, player color palettes, and phone/tablet breakpoint helpers (`phone-portrait`, `tablet-portrait`, `tablet-landscape`) in `src/ui/theme/tokens.ts`

**Checkpoint**: Foundation ready — user story implementation can begin.

---

## Phase 3: User Story 1 - Single-Device Pass-and-Play with Standard Ludo Rules (Priority: P1) 🎯 MVP

**Goal**: Deliver a complete, playable Single-Device pass-and-play Standard Ludo match on iOS/Android with 2–4 players, 8 protected squares, capture-to-base, 3-sixes penalty, exact finish, and victory detection.

**Independent Test**: Run `tests/engine/standardRules.test.ts` for all `rules.md` rules and edge cases, then launch the app on a phone/tablet, create a 2–4 player Single-Device Standard Ludo match, and play to victory.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T009 [P] [US1] Write headless unit tests for Standard Ludo (`createMatch`, `rollDice`, exit on 6, 8 protected squares, capture to base, allied group protection without blocking, 3 consecutive 6s penalty, exact finish, victory priority) in `tests/engine/standardRules.test.ts`

### Implementation for User Story 1

- [X] T010 [US1] Implement `createMatch`, `getLegalActions` (`EXIT_BASE`, `MOVE_PAWN`), and position mapping `(startOffset + progress) % 52` in `src/engine/moves.ts` citing `data-model.md` (`Match.players`, `Player.pawns`, `Pawn.state`, `Pawn.progress`)
- [X] T011 [US1] Implement `rollDice`, 3-consecutive-6s cancellation, `executeAction` (capture to `BASE`, non-cumulative extra roll on `SIX`/`CAPTURE`/`FINISH`, immediate victory check) in `src/engine/turn.ts` citing `data-model.md` (`Match.diceValue`, `Match.consecutiveSixes`, `Match.currentPlayerIndex`, `Match.turnNumber`)
- [X] T012 [P] [US1] Build `LudoBoard` vector/SVG component rendering the 52-square main track, 4 bases, 8 protected squares (starts + stars), private home paths, and center finish zone in `src/ui/components/LudoBoard.tsx`
- [X] T013 [P] [US1] Build `PawnToken` animated component with legal-move highlight and stacked pawn count badge in `src/ui/components/PawnToken.tsx`
- [X] T014 [P] [US1] Build `DiceControl` animated die component with input-locking during animations and non-active turns in `src/ui/components/DiceControl.tsx`
- [X] T015 [P] [US1] Build `PlayerPanel` component displaying player name, color, turn indicator, and finished pawn count in `src/ui/components/PlayerPanel.tsx`
- [X] T016 [US1] Build `HomeScreen` and `MatchSetupScreen` (Single-Device 2–4 players, names, colors, Standard ruleset selection) in `src/ui/screens/HomeScreen.tsx` and `src/ui/screens/MatchSetupScreen.tsx`
- [X] T017 [US1] Build `GameScreen` wiring the headless engine (`src/engine/`), step-by-step pawn/dice animation queue, and victory modal in `src/ui/screens/GameScreen.tsx`

**Checkpoint**: User Story 1 (MVP) is fully functional and independently testable.

---

## Phase 4: User Story 2 - Custom Prison Ludo Ruleset (Priority: P2)

**Goal**: Support the Custom Prison Ludo variant (`rues-ci.md`) across Single-Device and LAN setup: unprotected main track, imprisonment in captor's Prison Camp, 2-pawn main-track blockades, prisoner release on 6, and 0-capture win.

**Independent Test**: Run `tests/engine/customPrison.test.ts` and play a Custom Prison Ludo match verifying imprisonment on start/star squares, blockade blocking/dissolution, prisoner release, and victory with 0 captures.

### Tests for User Story 2

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T018 [P] [US2] Write headless unit tests for Custom Prison Ludo (no protected squares, imprisonment in captor camp, `RELEASE_PRISONER` on 6, release to base, exit blocked by enemy blockade, exit capturing isolated enemy with single extra roll, 2-pawn blockade blocking & dissolution, 0-capture win) in `tests/engine/customPrison.test.ts`

### Implementation for User Story 2

- [X] T019 [US2] Extend `getLegalActions` in `src/engine/moves.ts` to compute `RELEASE_PRISONER` actions and enforce main-track `blockadesEnabled` rules (blocking passage, landing, and start-square exit) citing `data-model.md` (`Pawn.state`, `Pawn.prisonCampOwnerId`, `RulesetConfig.blockadesEnabled`)
- [X] T020 [US2] Extend `executeAction` in `src/engine/turn.ts` to handle `IMPRISON_IN_CAMP` captures, `RELEASE_PRISONER` transitions (`PRISONER` → `BASE` at `progress: -1`, clearing `prisonCampOwnerId`), and `BLOCKADE_FORMED`/`BLOCKADE_DISSOLVED` events citing `data-model.md` (`Pawn.prisonCampOwnerId`, `RulesetConfig.captureAction`)
- [X] T021 [P] [US2] Build `PrisonCamp` UI component displaying captured opponent pawns with owner color/markers and tap-to-release selection on a 6 in `src/ui/components/PrisonCamp.tsx`
- [X] T022 [US2] Update `LudoBoard.tsx`, `MatchSetupScreen.tsx`, and `GameScreen.tsx` to allow selecting `CUSTOM_PRISON`, render active blockade indicators on main-track squares, and integrate `PrisonCamp` panels

**Checkpoint**: Both Standard Ludo and Custom Prison Ludo are playable and independently verified.

---

## Phase 5: User Story 3 - LAN Multiplayer Playing Across Devices (Priority: P3)

**Goal**: Enable 2–4 players on separate iOS/Android devices on the same local Wi-Fi or mobile hotspot (no internet) to host, discover/join, and play synchronized matches in either ruleset, with turn timer, disconnect grace period, and forfeit handling.

**Independent Test**: Run `tests/lan/protocolSync.test.ts` and verify a 2-device local Wi-Fi/hotspot match (discovery + manual Room Code/IP fallback, <500ms sync, out-of-turn rejection, grace-period reconnect, and forfeit preserving Prison Camp).

### Tests for User Story 3

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T023 [P] [US3] Write LAN protocol and timeout/forfeit tests (`JOIN_LOBBY`, `ROLL_INTENT`, `ACTION_INTENT`, `ACTION_REJECTED`, `RECONNECT`, `PLAYER_FORFEITED` preserving Prison Camp, `handleTurnTimeout`) in `tests/lan/protocolSync.test.ts` and `tests/engine/timeoutForfeit.test.ts`

### Implementation for User Story 3

- [X] T024 [US3] Implement `forfeitPlayer` (removing forfeited player's pawns while keeping their Prison Camp visible in `CUSTOM_PRISON`) and `handleTurnTimeout` in `src/engine/turn.ts`
- [X] T025 [P] [US3] Implement LAN message schemas, serialization, and validation helpers (`contracts/lan-protocol.md`) in `src/lan/protocol.ts` citing `data-model.md` (`LANLobby.roomCode`, `LANLobby.players`, `LANLobby.turnTimeoutSeconds`)
- [X] T026 [P] [US3] Implement mDNS/Zeroconf service advertisement/browsing (`_ludo-lan._tcp`) and local IPv4 discovery helper in `src/lan/discovery.ts`
- [X] T027 [US3] Implement `HostServer` (authoritative WebSocket/TCP server validating client intents via `src/engine/`, managing turn timers and disconnect grace periods, broadcasting `MATCH_STATE`) in `src/lan/hostServer.ts`
- [X] T028 [US3] Implement `PeerClient` (connecting via discovered lobby or manual Room Code/IP, sending intents, applying authoritative `MATCH_STATE` snapshots) in `src/lan/peerClient.ts`
- [X] T029 [US3] Build `LanLobbyScreen` (host lobby creation with Room Code/IP display, peer discovery list, manual IP join, player roster, ruleset & timer settings) in `src/ui/screens/LanLobbyScreen.tsx`
- [X] T030 [US3] Integrate LAN Host and Peer Client modes into `HomeScreen.tsx` and `GameScreen.tsx` (turn countdown badge, disconnect/forfeit banners, host-closed handling)

**Checkpoint**: LAN Multiplayer works end-to-end across iOS and Android devices with zero internet.

---

## Phase 6: User Story 4 - Responsive Phone & Tablet Experience (Priority: P4)

**Goal**: Ensure crisp, unobstructed, responsive layouts across 5-inch phones and up to 13-inch tablets (both portrait and landscape on tablets), clear multi-pawn disambiguation, and strict animation input locking.

**Independent Test**: Verify UI rendering and touch interaction across phone portrait, tablet portrait, and tablet landscape viewports with stacked blockades/cohabiting pawns.

### Implementation for User Story 4

- [X] T031 [US4] Implement adaptive `GameScreen` layouts for `phone-portrait` (stacked header/board/footer), `tablet-portrait`, and `tablet-landscape` (side-by-side board + player/prison/timer panels) in `src/ui/screens/GameScreen.tsx`
- [X] T032 [P] [US4] Add an interactive stacked-pawn disambiguation popover/selector in `src/ui/components/LudoBoard.tsx` and `src/ui/components/PawnToken.tsx` when multiple legal pawns share a square
- [X] T033 [P] [US4] Add distinct shape/icon accessibility markers alongside colors on `PawnToken.tsx`, bases, and `PrisonCamp.tsx` so colorblind players can distinguish all 4 players
- [X] T034 [US4] Audit and enforce global animation-queue input locking and snap-to-state recovery on app background/foreground transitions in `src/ui/screens/GameScreen.tsx`

**Checkpoint**: Phone and tablet layouts (portrait & landscape) render cleanly with zero clipping or duplicate-tap issues.

---

## Phase 7: User Story 5 - Single-Device AI Opponents & Game Persistence (Priority: P5)

**Goal**: Add Easy/Normal/Hard AI opponents for Single-Device mode, local auto-save/resume on app restart, and optional Full Ranking mode (1st/2nd/3rd place).

**Independent Test**: Run `tests/engine/ai.test.ts`, play a 1-human vs. 3-AI match, force-close and reopen the app to verify exact state restoration, and complete a Full Ranking match.

### Tests for User Story 5

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T035 [P] [US5] Write unit tests for `chooseAIAction` (`AI_EASY`, `AI_NORMAL`, `AI_HARD` legality and no future-roll lookahead) and `serializeMatch`/`deserializeMatch` in `tests/engine/ai.test.ts`

### Implementation for User Story 5

- [X] T036 [P] [US5] Implement `chooseAIAction` (`AI_EASY` random legal move, `AI_NORMAL` capture/exit/safe/advance heuristic, `AI_HARD` risk-and-opportunity evaluation) in `src/engine/ai.ts`
- [X] T037 [P] [US5] Implement `serializeMatch` and `deserializeMatch` in `src/engine/serializer.ts`
- [X] T038 [US5] Implement `AsyncStorage` auto-save/resume and user preferences persistence in `src/storage/matchStorage.ts`
- [X] T039 [US5] Update `MatchSetupScreen.tsx`, `HomeScreen.tsx`, and `GameScreen.tsx` to support AI seat selection, Full Ranking mode toggle, automatic AI turn execution, and "Resume Saved Match" prompt

**Checkpoint**: All 5 user stories are complete and independently testable.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, edge-case hardening, and documentation alignment.

- [X] T040 [P] Add in-app Rules Guide modal/screen summarizing Standard Ludo (`rules.md`) and Custom Prison Ludo (`rues-ci.md`) in `src/ui/screens/RulesScreen.tsx`
- [X] T041 Run full headless test suite (`npm test`) and TypeScript typecheck across `src/` and `tests/`
- [X] T042 Execute end-to-end validation scenarios in [quickstart.md](file:///home/pavel/luma/ludo/specs/001-mobile-ludo-game/quickstart.md) on phone and tablet viewports

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 — **BLOCKS** all user stories.
- **Phase 3 (US1 - MVP)**: Depends on Phase 2.
- **Phase 4 (US2 - Custom Prison)**: Depends on Phase 3 (extends `moves.ts`, `turn.ts`, `LudoBoard.tsx`, `GameScreen.tsx`).
- **Phase 5 (US3 - LAN Multiplayer)**: Depends on Phase 3 (and integrates US2 prison camp preservation on forfeit).
- **Phase 6 (US4 - Phone/Tablet UX)**: Depends on Phase 3 & Phase 4 (polishes board, prison camps, and stacked pawns).
- **Phase 7 (US5 - AI & Persistence)**: Depends on Phase 3 (and supports US2 rules in AI heuristics & serialization).
- **Phase 8 (Polish)**: Depends on all desired stories being complete.

### Parallel Opportunities

- **Phase 2**: `T006`, `T007`, `T008` can run in parallel after `T005`.
- **Phase 3 (US1)**: `T012`, `T013`, `T014`, `T015` (UI components) can run in parallel with `T010`–`T011` (engine) once `T009` tests are written.
- **Phase 5 (US3)**: `T025` (protocol) and `T026` (mDNS discovery) can run in parallel with `T024` (forfeit/timeout engine logic).
- **Phase 7 (US5)**: `T036` (AI) and `T037` (serializer) can run in parallel.

### Parallel Example: User Story 1

```text
# After T009 (tests) and T010-T011 (engine):
Parallel UI components:
- T012 [P] [US1] LudoBoard in src/ui/components/LudoBoard.tsx
- T013 [P] [US1] PawnToken in src/ui/components/PawnToken.tsx
- T014 [P] [US1] DiceControl in src/ui/components/DiceControl.tsx
- T015 [P] [US1] PlayerPanel in src/ui/components/PlayerPanel.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) + Phase 2 (Foundational).
2. Complete Phase 3 (User Story 1: Single-Device Standard Ludo).
3. **STOP and VALIDATE**: Run `tests/engine/standardRules.test.ts` and play a full Single-Device match on phone/tablet.

### Incremental Delivery

1. **MVP**: Setup + Foundational + US1 (Single-Device Standard Ludo).
2. **Ruleset Expansion**: Add US2 (Custom Prison Ludo).
3. **Multi-Device**: Add US3 (LAN Multiplayer over Wi-Fi/hotspot).
4. **Adaptive Polish & Solo Play**: Add US4 (Tablet/Phone responsive layouts + accessibility) and US5 (AI + Auto-Save/Resume).
