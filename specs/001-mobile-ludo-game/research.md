# Research & Technical Decisions: Mobile Ludo Game

**Feature**: `001-mobile-ludo-game` | **Date**: 2026-11-22

## 1. Cross-Platform Mobile Framework

- **Decision**: React Native with Expo (TypeScript) using a Development Build (`expo-dev-client`) for native LAN networking modules.
- **Rationale**:
  - Targets both **iOS (15+)** and **Android (API 24+)** from a single codebase, covering both phones and tablets.
  - Node.js (`v26.12.1`) and TypeScript tooling are already available in the environment, enabling immediate headless engine development and fast Vitest/Jest unit testing without simulator overhead.
  - Expo's `useWindowDimensions` and Flexbox/Reanimated primitives provide deterministic, 60fps responsive layouts for 5-inch phones through 13-inch tablets.
- **Alternatives Considered**:
  - *Flutter (Dart)*: Strong cross-platform UI, but Dart/Flutter SDK is not installed in the workspace environment and would require a separate toolchain.
  - *Native Swift + Kotlin*: Doubles UI and LAN implementation effort with higher drift risk between iOS and Android.

## 2. Pure Headless Rules Engine Architecture

- **Decision**: Isolate all game logic (`src/engine/`) as a pure, side-effect-free TypeScript module with zero React Native or network imports.
- **Rationale**:
  - Satisfies Constitution Principle I (Pure, Deterministic Rules Engine) and Principle V (Test-First Rules & Sync Verification).
  - The exact same engine runs in Single-Device mode, drives AI decisions, powers the authoritative LAN Host, and executes in headless unit tests.
  - Supports **Standard Ludo** (`rules.md`), **African Ludo** (`rules-ci.md`), and **Custom Ludo** via a single `RulesetConfig` object rather than separate game loops.
- **Alternatives Considered**:
  - *UI-coupled state hooks*: Violates determinism and makes automated testing of 3-sixes, blockades, and prison edge cases brittle.

## 3. LAN Discovery & Authoritative Transport (No Internet)

- **Decision**: Host-authoritative **TCP/WebSocket** server on the host device paired with **mDNS/Zeroconf** local service discovery and a **manual Room Code / Local IP:Port** fallback.
- **Rationale**:
  - Works on local Wi-Fi routers and mobile hotspots with zero internet access.
  - WebSocket framing over local TCP provides ordered, reliable message delivery for turn intents and full state snapshots (`<500ms` latency on local Wi-Fi).
  - Manual IP/Room Code fallback guarantees connectivity even on restrictive hotspots or enterprise Wi-Fi that block mDNS multicast.
  - **Platform Permissions Required**:
    - iOS: `NSLocalNetworkUsageDescription` and `NSBonjourServices` (`_ludo-lan._tcp`) in `Info.plist`.
    - Android: `INTERNET`, `ACCESS_WIFI_STATE`, `ACCESS_NETWORK_STATE`, and `CHANGE_WIFI_MULTICAST_STATE` in `AndroidManifest.xml`.
- **Alternatives Considered**:
  - *Raw UDP*: Requires building custom reliability, ordering, and fragmentation handling for state snapshots.
  - *Bluetooth / Nearby Connections*: Higher platform-specific complexity across iOS/Android interoperability compared to standard local IP sockets.

## 4. Responsive Phone & Tablet Layout Strategy

- **Decision**: Breakpoint-driven adaptive layout (`phone-portrait` vs. `tablet-portrait` vs. `tablet-landscape`) with a square-aspect-ratio vector/canvas board.
- **Rationale**:
  - On phones (`width < 600dp`), the square board occupies full width, with compact player/prison bars and dice controls stacked above and below.
  - On tablets (`width >= 600dp`), landscape mode places the large square board on one side and dedicated Player Status, Prison Camp, and Turn Log/Dice panels alongside it; portrait mode scales the board proportionally with expanded touch targets.
  - Stacked pawns (blockades or cohabiting pawns) render with a badge count and an expandable tap-picker when multiple legal pawns share a square.
- **Alternatives Considered**:
  - *Fixed phone layout scaled up*: Wastes tablet screen space and leaves prison camps cramped on landscape tablets.

## 5. Local Persistence & Serialization

- **Decision**: JSON-serialized `MatchState` persisted to `AsyncStorage` after every resolved turn/action in Single-Device mode.
- **Rationale**:
  - Simple, reliable, offline-first key-value storage for restoring exact pawn positions, prison camps, consecutive-6 count, and turn state on app restart.
- **Alternatives Considered**:
  - *SQLite*: Overkill for storing a single active local match snapshot and user settings.
