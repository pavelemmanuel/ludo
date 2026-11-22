# Implementation Plan: Mobile Ludo Game (Single-Device & LAN)

**Branch**: `001-mobile-ludo-game` | **Date**: 2026-11-22 | **Spec**: [spec.md](file:///home/pavel/luma/ludo/specs/001-mobile-ludo-game/spec.md)

**Input**: Feature specification from `/specs/001-mobile-ludo-game/spec.md`

## Summary

Build a cross-platform mobile Ludo application for **iOS and Android** (phones and tablets) supporting **Single-Device Pass-and-Play** (with optional AI and local auto-save) and **LAN Multiplayer** (local Wi-Fi / hotspot, zero internet), implementing both **Standard Ludo** (`rules.md`) and **Custom Prison Ludo** (`rues-ci.md`). The architecture isolates a pure, deterministic TypeScript rules engine (`src/engine/`) shared across Single-Device play, AI, and an authoritative LAN Host WebSocket/mDNS coordinator, paired with a responsive React Native (Expo) UI that adapts cleanly from 5-inch phones to 13-inch tablets.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode) on Node.js 20+ / React Native (Expo SDK 52+)  
**Primary Dependencies**: React Native, Expo (`expo-dev-client`), `react-native-reanimated`, `react-native-svg`, `@react-native-async-storage/async-storage`, `react-native-zeroconf` (mDNS discovery), `react-native-tcp-socket` (LAN WebSocket/TCP host & client)  
**Storage**: `@react-native-async-storage/async-storage` for Single-Device auto-save/resume and user preferences  
**Testing**: Vitest (headless engine, AI, and LAN protocol unit/integration tests) + React Native Testing Library (responsive layout & interaction locking)  
**Target Platform**: iOS 15+ and Android API 24+ (smartphones 5"+ and tablets up to 13")  
**Project Type**: Mobile application (cross-platform iOS/Android) with headless shared game engine  
**Performance Goals**: 60 fps board/pawn animations; <500ms LAN state sync on local Wi-Fi  
**Constraints**: 100% offline-capable (no internet required for Single-Device or LAN); zero UI mutation of game state; strict input locking during animations  
**Scale/Scope**: 2–4 players per match, 16 pawns max, 2 rulesets, 2 play modes, ~6 primary screens (Home, Setup, LAN Browser/Lobby, Game Board, Rules Guide, Settings)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate Requirement | Status |
|---|---|---|
| I. Pure, Deterministic Rules Engine | `src/engine/` has zero UI/network imports; UI never mutates pawn/prison state directly | PASS |
| II. Dual-Ruleset Parity & Configurability | Single `RulesetConfig` drives both `STANDARD` and `CUSTOM_PRISON` in both play modes | PASS |
| III. Cross-Platform & Adaptive Phone/Tablet UX | Shared iOS/Android UI with `phone-portrait`, `tablet-portrait`, and `tablet-landscape` layouts | PASS |
| IV. Authoritative State & Offline-First Multiplayer | Local auto-save for Single-Device; host-authoritative LAN over Wi-Fi/hotspot with intent-only clients | PASS |
| V. Test-First Rules & Sync Verification | Headless Vitest suite covers all rules, edge cases, AI, and LAN state sync before UI integration | PASS |

*Post-Phase 1 Re-Check*: All design artifacts (`research.md`, `data-model.md`, `contracts/engine-api.md`, `contracts/lan-protocol.md`, `quickstart.md`) preserve strict separation between `src/engine/`, `src/lan/`, and `src/ui/` with zero constitution violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-mobile-ludo-game/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   ├── engine-api.md
│   └── lan-protocol.md
└── tasks.md             # Phase 2 output (/speckit-tasks command)
```

### Source Code (repository root)

```text
src/
├── engine/              # Pure, headless TypeScript rules engine (zero UI/RN imports)
│   ├── types.ts         # Match, Player, Pawn, RulesetConfig, LegalAction, GameEvent
│   ├── rulesets.ts      # STANDARD and CUSTOM_PRISON preset configs & board constants
│   ├── moves.ts         # Legal action calculation, blockades, exact finish
│   ├── turn.ts          # Dice roll, 3-sixes penalty, captures, imprisonment, victory
│   ├── ai.ts            # Easy / Normal / Hard AI move selection
│   └── serializer.ts    # Match JSON serialization/deserialization
├── lan/                 # Local network discovery & host-authoritative sync
│   ├── protocol.ts      # Message types & payload validation
│   ├── discovery.ts     # mDNS/Zeroconf advertisement & browsing + IP fallback
│   ├── hostServer.ts    # Authoritative WebSocket/TCP host + grace-period/forfeit timers
│   └── peerClient.ts    # Client intent sender & state snapshot receiver
├── storage/             # Offline persistence
│   └── matchStorage.ts  # AsyncStorage auto-save/resume & settings
├── i18n/                # EN / FR localization strings
│   └── translations.ts
└── ui/                  # Responsive React Native UI (iOS & Android, Phone & Tablet)
    ├── theme/           # Colors, typography, responsive breakpoints
    ├── components/
    │   ├── LudoBoard.tsx        # 52-track, home paths, center, star/safe squares, blockades
    │   ├── PawnToken.tsx        # Animated pawn + stacked count badge + shape/icon marker
    │   ├── PrisonCamp.tsx       # Custom Prison captor camp display & prisoner selection
    │   ├── DiceControl.tsx      # Animated die + animation input lock
    │   └── PlayerPanel.tsx      # Turn indicator, timer, finished/forfeit status
    └── screens/
        ├── HomeScreen.tsx
        ├── MatchSetupScreen.tsx # Single-Device & LAN Host setup (ruleset, players, AI)
        ├── LanLobbyScreen.tsx   # LAN discovery, room code/IP join, ready roster
        └── GameScreen.tsx       # Adaptive phone-portrait & tablet-landscape/portrait layout

tests/
├── engine/
│   ├── standardRules.test.ts    # All rules.md & EDGE-001..020 scenarios
│   ├── customPrison.test.ts     # All rues-ci.md scenarios (imprison, release, blockades)
│   ├── ai.test.ts               # Easy/Normal/Hard AI legality & no-lookahead
│   └── timeoutForfeit.test.ts   # Turn timer & forfeit camp preservation
└── lan/
    └── protocolSync.test.ts     # Host-client intent validation, reject, reconnect, forfeit
```

**Structure Decision**: Single cross-platform Expo/React Native repository with a strictly isolated `src/engine/` package so all game rules can be developed and verified headlessly in Node/Vitest before wiring UI and native LAN modules.

## Complexity Tracking

> No Constitution Check violations; no extra complexity justifications required.
