<!--
Sync Impact Report:
- Version change: 1.1.0 → 1.2.0
- Modified principles: None
- Added principles:
  - VI. Tactile Tabletop Art Direction & Game-Feel ("Juice")
- Modified sections:
  - Platform & Technical Constraints (added Materiality & Visual Hierarchy and Sensory Feedback standards)
  - Development Workflow & Quality Gates (added Game-Feel & Art Direction review gate)
- Removed sections: None
- Follow-up TODOs: None
-->

# Ludo Mobile Constitution

## Core Principles

### I. Pure, Deterministic Rules Engine

The game rules engine MUST be completely decoupled from the user interface, animations, and network transport. All state transitions—including dice rolls, legal move calculation, captures, imprisonments, blockades, and victory checks—MUST be deterministic given the current match state and die value. The UI MUST only render validated state and MUST never mutate pawn positions, prisons, or turn order directly.

### II. Ruleset Parity & Configurability

The engine MUST support **Standard Ludo** (`rules.md`), **African Ludo** (`rules-ci.md`), and one configurable **Custom Ludo** mode through centralized, explicit rule configurations. All three modes MUST be equally playable in Single-Device and LAN modes, with zero ambiguity in edge-case resolution.

### III. Cross-Platform & Adaptive Phone/Tablet UX

The application MUST run on both **iOS and Android** and MUST provide a responsive, adaptive layout for both **phone screens** and **tablet screens**. Phone layouts MUST prioritize ergonomic portrait play without scrolling or overlap, while tablet layouts MUST support both portrait and landscape orientations with side-by-side board and status/prison panels. Stacked pawns, blockades, protected squares, and prison camps MUST remain legible and accurately tappable across all supported screen sizes.

### IV. Authoritative State & Offline-First Multiplayer

Both play modes MUST function without an internet connection. Single-Device mode MUST auto-save match state locally for seamless resume after app interruption. In LAN Multiplayer mode, the host device MUST act as the authoritative rules engine (generating/validating dice rolls and moves and broadcasting synchronized state), while peer devices MUST only send player action intents and handle temporary disconnects gracefully.

### V. Test-First Rules & Sync Verification (NON-NEGOTIABLE)

The rules engine MUST be fully testable headlessly without a graphical UI. Automated tests MUST cover all mandatory rules and edge cases from the presets and configured rule combinations—including three consecutive 6s, exact finish, protected squares, imprisonment and release, blockade formation and dissolution, and animation/turn locking—as well as LAN state synchronization and reconnection.

### VI. Tactile Tabletop Art Direction & Game-Feel ("Juice")

The application MUST look, sound, and feel like a crafted tabletop board game ("Royal Tabletop & Dungeon Prison" aesthetic), never a generic flat utility app with basic transitions:

- **Tactile Materiality & Depth**: The board MUST feature a framed tabletop presentation (beveled royal gold/obsidian rim, recessed base sockets with inner shadows, distinct track tiles with subtle inner bevels, and an ornate 4-triangle center crown). Pawns MUST render as sculpted, multi-layered 3D-style game pieces with base pedestals, specular highlights, and drop shadows rather than flat circles.
- **Thematic Mode Identity**: In **Standard Ludo**, protected start and star squares MUST glow with royal shield/crest motifs. In **African Ludo**, each player's Prison Camp MUST look like a physical iron-barred dungeon cell holding captured enemy pawns, and active 2-pawn Blockades MUST render with an interlocking fortress/shield barrier visual on the board tile.
- **Choreographed Motion & Sensory Juice**: Dice rolls MUST feature multi-frame tumbling, bounce scale, and pip-reveal impact. Pawns MUST hop tile-by-tile along their path with parabolic arc scaling rather than teleporting instantaneously. Captures, imprisonments, prison breaks, blockade formations, and center arrivals MUST trigger distinct visual callouts/effects and tactile haptic/audio feedback.
- **Game-First HUD & Menus**: Screens and HUD controls MUST use game-styled crests, embossed arcade/tabletop buttons, glowing active-turn banners, and die trays rather than plain web/app form cards.

## Platform & Technical Constraints

- **Target Devices**: iOS and Android smartphones (from 5-inch viewports) and tablets (up to 13-inch viewports).
- **Reference Test Devices (ADB)**: Connected Android devices available for physical layout and two-device LAN testing: `4I7WWVWZ9SOCYQO` (phone) and `662648e9` (tablet).
- **Interaction Safety**: Rapid taps and out-of-turn inputs MUST be rejected during dice rolls, pawn movement animations, and non-active turns.
- **State Clarity**: All pawn states (`BASE`, `TRACK`, `PRISONER`, `HOME_PATH`, `FINISHED`), captor prison camps, and active blockades MUST be visually unambiguous.
- **Visual & Sensory Polish**: All animations MUST maintain 60fps smoothness while keeping logical state strictly authoritative in `src/engine/`.

## Development Workflow & Quality Gates

- All features follow the Spec Kit workflow (`spec` → `plan` → `tasks` → `implement`).
- Every change to core game logic MUST pass headless ruleset unit tests for Standard, African, and Custom Ludo before merging.
- UI changes MUST be verified on both phone and tablet aspect ratios (including tablet landscape), using the connected ADB devices (`4I7WWVWZ9SOCYQO` for phone, `662648e9` for tablet) when available for physical on-device and LAN verification.
- UI deliverables MUST satisfy Principle VI (sculpted pawns, beveled board framing, iron-barred prison cells, tile-by-tile pawn hopping, and tactile dice tray) before being marked complete.

## Governance

This constitution supersedes all ad-hoc architectural or design decisions. Amendments require updating this document with a clear rationale, incrementing the version according to semantic versioning (`MAJOR` for backward-incompatible principle removals or redefinitions, `MINOR` for new principles or material expansions, `PATCH` for clarifications and wording fixes), and verifying alignment across active specifications and plans.

**Version**: 1.2.0 | **Ratified**: 2026-11-22 | **Last Amended**: 2026-11-22
