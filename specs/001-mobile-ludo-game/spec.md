# Feature Specification: Mobile Ludo Game (Single-Device & LAN)

**Feature Branch**: `001-mobile-ludo-game`

**Created**: 2026-11-22

**Status**: Draft

**Input**: User description: "build a mobile ludo game in two version single phone playing and lan playing. The app should be playable both on phone screen and tablet. It should be both for ios and andoid. The games rules for the two rules version are in rules.md and rules-ci.md"

## Clarifications

### Session 2026-11-22

- Q: What should happen when a player in a LAN match disconnects and does not reconnect within the grace period? → A: Forfeit the disconnected player and remove their pawns from the board.
- Q: In African Ludo, what should happen to enemy prisoners held in a player's prison camp if that player forfeits or disconnects past the grace period? → A: Keep the forfeiting player's prison camp visible so owners can still release their prisoners on a 6.
- Q: How should the per-turn timer behave by default in Single-Device and LAN matches? → A: Enabled by default in LAN mode (configurable by host), disabled by default in Single-Device mode.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Single-Device Pass-and-Play with Standard Ludo Rules (Priority: P1)

Two to four players gather around a single phone or tablet (iOS or Android) to play a complete game of Standard Ludo without needing an internet connection. Players select the number of participants (2–4), choose their colors and names, and take turns rolling the die and moving their four pawns from their starting base, around the 52-square main track, into their private 5-square home path, and finally into the center finish zone.

**Why this priority**: Single-device pass-and-play using the standard ruleset is the core playable experience. Delivering this story alone provides a complete, self-contained mobile board game.

**Independent Test**: Can be fully tested on a single phone or tablet by starting a 2-to-4-player Standard Ludo match, playing through pawn exits, captures, protected squares, three-sixes penalties, exact finishes, and declaring a winner when the first player gets all four pawns to the center.

**Acceptance Scenarios**:

1. **Given** a new Standard Ludo match with 2 to 4 players, **When** the game starts, **Then** each player has 4 pawns in their base, the first player is chosen randomly, and turn order is fixed.
2. **Given** an active player's turn with all pawns in base, **When** the player rolls 1–5, **Then** no pawn can move and the turn passes to the next active player.
3. **Given** an active player's turn, **When** the player rolls a 6, **Then** they may either place one pawn from their base onto their start square (consuming the 6 without advancing further) or move an active pawn 6 squares, and they receive one extra roll after resolving the move.
4. **Given** a player rolls three consecutive 6s in one turn, **When** the third 6 is rolled, **Then** the third roll is cancelled, the first two moves remain valid, and the turn immediately ends.
5. **Given** a pawn lands on an ordinary main-track square occupied by a single opponent pawn, **When** the move resolves, **Then** the opponent pawn returns to its base (resetting its progress), and the capturing player receives one extra roll (non-cumulative if the move was already made on a 6).
6. **Given** a pawn lands on one of the 8 protected squares (4 start squares and 4 star squares) or an opponent's allied group of multiple pawns on an ordinary square, **When** the move resolves, **Then** no capture occurs and pawns of different colors coexist on that square.
7. **Given** a pawn is in its private home path, **When** the player rolls a number greater than the exact remaining distance to the center, **Then** that pawn cannot move; **When** the player rolls the exact remaining distance, **Then** the pawn finishes, is locked in the center, and grants one extra roll unless it is the player's 4th finished pawn (which triggers immediate victory).

---

### User Story 2 - African Ludo Ruleset (Priority: P2)

Players can select the **African Ludo** ruleset when creating a match (in either Single-Device or LAN mode). In this variant, there are no protected squares anywhere on the main track, capturing an isolated enemy pawn sends it to the captor's prison camp instead of back to its base, two or more allied pawns on the same main-track square form an impassable blockade, and rolling a 6 is required to release a prisoner back to its owner's base.

**Why this priority**: Imprisonment and blockades change gameplay strategy while reusing the core board and turn loop.

**Independent Test**: Can be fully tested by starting an African Ludo match and verifying that start/star squares allow captures, captured pawns enter the captor's prison camp, 2+ allied pawns block enemy passage and landing, and rolling a 6 can release a prisoner to its own base even if an enemy blockade occupies the start square.

**Acceptance Scenarios**:

1. **Given** an African Ludo match, **When** a pawn lands on a main-track square (including start and star squares) occupied by exactly one opponent pawn, **Then** the opponent pawn is captured, enters the `PRISONER` state, and is placed in the capturing player's prison camp.
2. **Given** a player has one or more pawns in enemy prison camps, **When** that player rolls a 6, **Then** they may choose to release one of their prisoners from any enemy prison camp onto their own color's start square (consuming the 6 and granting an extra roll).
3. **Given** a player rolls a 6 to exit a pawn from base, **When** the start square contains a single opponent pawn, **Then** the opponent is imprisoned and the 6 grants one extra roll. An enemy blockade prevents the exit.
4. **Given** two or more allied pawns occupy the same main-track square, **When** an opponent pawn attempts to land on, pass through, or capture that square, **Then** the move is illegal and blocked; **When** one allied pawn leaves leaving only one pawn behind, **Then** the blockade dissolves and the remaining pawn becomes capturable.
5. **Given** a player has 0 captures but moves all 4 of their pawns to the center, **When** the 4th pawn reaches the center, **Then** that player immediately wins the game.

---

### User Story 3 - LAN Multiplayer Playing Across Devices (Priority: P3)

Two to four players on separate iOS and Android phones or tablets connected to the same local Wi-Fi network or mobile hotspot play together without an internet connection. One player hosts a match (choosing Standard Ludo, African Ludo, or Custom Ludo), and the other players discover the lobby on the local network (or join via room code / local address) and play in real time with synchronized board state.

**Why this priority**: LAN multiplayer is the second major play mode requested by the user, enabling multi-device play across iOS and Android without requiring external servers or internet access.

**Independent Test**: Can be fully tested with 2 to 4 physical or simulated devices on the same local network by hosting a lobby on one device, joining from the other devices, playing turns with synchronized dice rolls and moves, and verifying disconnection/reconnection handling.

**Acceptance Scenarios**:

1. **Given** devices connected to the same local network, **When** one player creates a LAN game and selects a ruleset, **Then** other players on the same network see the lobby in their LAN browser (and can also join via displayed room code or local address) and can join until the room reaches 4 players or the host starts the match (minimum 2 players).
2. **Given** a LAN match in progress, **When** the active player rolls the die and selects a pawn, **Then** the host validates the roll and move, updates the authoritative game state, and all connected devices display the exact same board state, dice result, prisons, and turn indicator.
3. **Given** a non-active player attempts to roll or move out of turn, **When** the action is sent, **Then** it is rejected and the game state remains unchanged.
4. **Given** a player temporarily loses local network connectivity during a LAN match, **When** they reconnect within the grace period, **Then** their device restores the current authoritative board state and they resume play seamlessly; if the host disconnects or a player forfeits, remaining players are notified clearly.

---

### User Story 4 - Responsive Phone & Tablet Experience (Priority: P4)

Players on both compact smartphones and large tablets (across iOS and Android) enjoy a clear, comfortable, and responsive interface. The game board, pawn bases, prison camps (in African Ludo), dice control, and player status panels adapt cleanly to different screen sizes, aspect ratios, and orientations without overlapping or clipping interactive elements.

**Why this priority**: Ensuring usability across both phones and tablets on iOS and Android is an explicit requirement that directly affects playability and tap accuracy.

**Independent Test**: Can be tested across small phone viewports, large phone viewports, and tablet viewports (in both portrait and landscape) to verify that all board squares, stacked pawns, prison camps, and controls remain legible, unobstructed, and easily tappable.

**Acceptance Scenarios**:

1. **Given** a user opens the app on a phone, **When** viewing menus and the game board, **Then** the board fills the primary viewport cleanly with player bases, prison indicators, and dice controls positioned above/below without scrolling or overlap.
2. **Given** a user opens the app on a tablet in portrait or landscape orientation, **When** viewing the game board, **Then** the layout adapts to use the extra screen space (e.g., side-by-side board and player/prison/turn panels) with proportional, crisp visuals and comfortable touch targets.
3. **Given** multiple pawns share a single square (allied blockade or cohabiting pawns on a protected square), **When** displayed on phone or tablet, **Then** the game clearly indicates the count and colors of all pawns on that square and allows unambiguous selection of any legal pawn.
4. **Given** an animation (dice roll or step-by-step pawn movement) is playing, **When** the user taps the die or another pawn, **Then** duplicate rolls and out-of-turn/concurrent moves are ignored until the animation completes.

---

### User Story 5 - Single-Device AI Opponents & Game Persistence (Priority: P5)

In Single-Device mode, a solo player or small group can fill remaining seats with AI opponents (Easy, Normal, or Hard difficulty). Additionally, single-device games are automatically saved locally so players can close and reopen the app to resume an interrupted match, and players can optionally enable Full Ranking mode (where remaining players continue after the winner finishes to determine 2nd and 3rd place).

**Why this priority**: AI opponents allow solo testing and single-player enjoyment, while local auto-save protects players from losing progress during mobile interruptions.

**Independent Test**: Can be tested by starting a 1-human vs. 1–3 AI match, closing and reopening the app mid-game to verify exact state restoration (turn, dice/consecutive-6 count, pawn positions, prisons), and completing a Full Ranking match to verify 1st/2nd/3rd place assignment.

**Acceptance Scenarios**:

1. **Given** a Single-Device game setup, **When** the user assigns 1 to 3 seats to AI (choosing Easy, Normal, or Hard), **Then** AI players automatically roll and select legal moves on their turns without knowing future dice outcomes.
2. **Given** an active Single-Device game, **When** the app is closed or backgrounded and later reopened, **Then** the player is offered to resume the saved match with identical pawn positions, prison contents, consecutive-6 count, and current turn.
3. **Given** Full Ranking mode is enabled, **When** the first player finishes all 4 pawns, **Then** they are awarded 1st place and skipped in future turns while remaining players continue until all places are determined.

---

### Edge Cases

- **No legal moves available**: When a roll leaves no legal action, the turn passes to the next player regardless of the die value.
- **Three consecutive 6s**: If a player rolls 6, then 6, then 6 in the same turn, the 3rd 6 is cancelled without moving any pawn, the first two moves are preserved, and the turn immediately passes. Capture or finish bonus rolls do not increment the consecutive-6 counter.
- **Simultaneous bonus triggers**: If a move on a 6 also results in a capture (e.g., exiting onto an isolated enemy pawn in African Ludo, or landing on an opponent with a 6), the player receives only **one** extra roll, never stacked multiple rolls.
- **Victory priority over bonus**: If a player's 4th pawn reaches the center, the game immediately verifies victory and ends the match (or assigns rank in Full Ranking mode) before granting any finish extra roll.
- **Exit blocked by enemy blockade (African Ludo)**: If an enemy blockade occupies the start square, a pawn cannot exit the base. On a 6, the player can still release a prisoner to its own base or move an active pawn if legal.
- **Blockade dissolution (African Ludo)**: When a 2-pawn blockade has one pawn moved away, the remaining single pawn immediately loses blockade protection and becomes capturable.
- **Rapid double-taps & interrupted animations**: Double-tapping the die or a pawn must never trigger two rolls or two moves; if an animation is interrupted (e.g., app backgrounded or brief LAN hiccup), the visual board must snap to the authoritative logical state.
- **LAN Host/Peer disconnect**: If a peer disconnects in LAN mode, their turn timer or pause state handles the interruption gracefully and allows reconnection; if the host leaves, the match ends cleanly with a clear notification to all peers.

## Requirements *(mandatory)*

### Functional Requirements

#### Game Modes, Platforms & Setup
- **FR-001**: The application MUST run natively on both iOS and Android devices and adapt its layout to both smartphone and tablet screen sizes (and portrait/landscape orientations on tablets).
- **FR-002**: The application MUST provide two play modes: **Single-Device (Pass-and-Play)** on one device and **LAN Multiplayer** across 2 to 4 devices on the same local network without requiring internet access.
- **FR-003**: Both Single-Device and LAN modes MUST allow the host/creator to select **Standard Ludo**, **African Ludo**, or **Custom Ludo** before starting. Custom Ludo exposes base exit, safe squares, blockades, capture and prison behavior, extra rolls, the third-six penalty, exact finish, direct finish from the colored lane, win condition, and turn timer. The host applies and shares these options in LAN matches.
- **FR-004**: A match MUST support 2 to 4 players, assigning each player a unique color (Red, Blue, Yellow, or Green), 4 pawns, a private base, a color-specific start square spaced 13 squares apart on the 52-square main track, and a private 5-square home path leading to the center finish zone.
- **FR-004a**: Two-color duel is available with any ruleset for exactly two players. One owns Red and Yellow and the other Green and Blue. Each player takes one turn and can spend the roll on either color. Pawns of one owner cannot capture each other. Blockades still require two pawns of the same color. A player must finish all eight pawns to win.
- **FR-005**: In Single-Device mode, the creator MUST be able to configure each seat as Human or AI (Easy, Normal, or Hard difficulty) as long as at least one seat is Human.

#### Core Turn, Dice & Movement Rules (Preset Defaults)
- **FR-006**: The game MUST use a single 6-sided die producing values 1 through 6 with uniform probability (1/6 each).
- **FR-007**: Only the active player MAY roll the die, and rolling MUST be disabled during opponent turns, active animations, pending pawn selection, or after game over.
- **FR-008**: A die value MUST be applied in full to a single legal pawn action (exit, release, or forward move) and MUST NOT be split across multiple pawns or used to move backward.
- **FR-009**: Exiting a pawn from base MUST require rolling a 6, place the pawn on its color's start square at progress `0`, and consume the entire 6 roll.
- **FR-010**: Rolling a 6 MUST grant one extra roll after the move resolves, except when a player rolls three consecutive 6s in the same turn, in which case the third 6 is cancelled and the turn immediately ends (preserving the first two moves).
- **FR-011**: By default, entering the center requires the exact remaining steps. Finishing a pawn locks it permanently (`FINISHED`). Standard Ludo grants an extra roll for finishing a pawn unless it is the player's fourth; Custom Ludo can toggle this bonus.
- **FR-012**: Victory MUST be checked immediately after every move; the first player to finish all 4 pawns wins immediately in Classic win mode (or takes the next rank in optional Full Ranking mode and is excluded from subsequent turns).
- **FR-013**: The game MUST play a sole legal action automatically after presenting the die result. With multiple legal actions, the UI MUST let the player choose. With no legal actions, the turn passes to the next player, including on a six.

#### Standard Ludo Ruleset (`rules.md`)
- **FR-014**: In Standard Ludo, the 52-square main track MUST include 8 protected squares (the 4 start squares and 4 star-marked squares) where captures are forbidden and multiple colors may coexist.
- **FR-015**: In Standard Ludo, landing on an unprotected main-track square occupied by a single opponent pawn MUST capture that pawn and return it to its own base (progress `-1`), granting the captor one non-cumulative extra roll.
- **FR-016**: In Standard Ludo, multiple allied pawns sharing an ordinary main-track square MUST be protected against single capture, while still allowing opponent pawns to pass through or land on the square without blocking passage (blockades disabled by default).

#### African Ludo Ruleset (`rules-ci.md`)
- **FR-017**: In African Ludo, NO squares on the 52-square main track (including start squares and star squares) MUST be protected from capture.
- **FR-018**: In African Ludo, each player MUST have a visible Prison Camp distinct from their base, displaying captured opponent pawns with their original owner's color.
- **FR-019**: In African Ludo, landing on a main-track square occupied by exactly one opponent pawn MUST capture that pawn into the `PRISONER` state and place it in the capturing player's Prison Camp. The capture grants no extra roll.
- **FR-020**: In African Ludo, two or more allied pawns occupying the same main-track square MUST form a **Blockade** that prevents opponent pawns from landing on, passing through, or capturing any pawn on that square. Blockades MUST dissolve automatically when fewer than 2 allied pawns remain on the square. Blockades apply only on the main track, not in private home paths.
- **FR-020a**: In African Ludo, an allied pawn cannot pass through its own blockade. It may land on the square to join the stack and depart on a later legal roll. Custom Ludo can toggle this rule when blockades are enabled.
- **FR-020b**: In every mode with blockades, a move cannot form a blockade on the start square of an opponent who has neither finished nor forfeited. One pawn can occupy the square. A blockade present in an older save continues to apply until it dissolves.
- **FR-021**: In African Ludo, rolling a 6 MUST allow the active player to release one of their `PRISONER` pawns (from any enemy Prison Camp) to the owner's base (progress `-1`), consuming the 6 and granting one non-cumulative extra roll.
- **FR-022**: In African Ludo, an enemy blockade at the start square prevents a base exit. Exiting onto an isolated opponent pawn captures and imprisons that pawn. The 6 grants one extra roll.
- **FR-023**: In African Ludo, winning MUST NOT require any captures; the first player to move all 4 pawns to `FINISHED` wins even with zero captures.
- **FR-023a**: In African Ludo, the entry roll places a pawn on the corresponding square of its home lane. From that square, the pawn may only move on a roll that takes it exactly to the center in one move.
- **FR-023b**: In African Ludo, reaching the center grants no extra roll. A valid six still grants its regular extra roll if the player has not finished.

#### LAN Multiplayer
- **FR-024**: In LAN mode, a host device MUST be able to create a local lobby, broadcast/advertise its presence on the local network, and display a room code / local connection address for manual fallback joining.
- **FR-025**: In LAN mode, the host device MUST act as the authoritative game engine: generating/validating dice rolls, validating all player move intents, resolving captures/prisons/blockades/victories, and broadcasting synchronized state updates to all connected peers.
- **FR-026**: LAN clients MUST only send player action intents (roll request, selected pawn/prisoner action, forfeit) and MUST reject out-of-turn or illegal actions locally and on the host.
- **FR-027**: LAN mode MUST handle temporary peer disconnections by preserving the match state and allowing the disconnected player to rejoin and resynchronize within a configurable grace period; if the grace period expires without reconnection, the player MUST be forfeited and their pawns removed from the board (or if only one active player remains, that player wins). In African Ludo, a forfeiting player's Prison Camp MUST remain visible so the owners of any held prisoners can still release them on a 6.

#### Persistence, Animations & Accessibility
- **FR-028**: Single-Device matches MUST auto-save after each resolved turn/action so players can resume an interrupted game upon reopening the app.
- **FR-029**: Dice rolls and step-by-step pawn movements MUST animate smoothly without affecting logical game state, and all interactive controls MUST remain locked against duplicate taps during animations.
- **FR-030**: The UI MUST clearly distinguish pawn states (`BASE`, `TRACK`, `PRISONER`, `HOME_PATH`, `FINISHED`), protected squares (Standard mode), blockades (African Ludo), and prison camp contents on both phone and tablet screens.
- **FR-031**: A configurable per-turn timer MUST be enabled by default in LAN mode (configurable by the host) and disabled by default in Single-Device mode (available as an optional setting); when a turn timer expires, the engine MUST apply a deterministic timeout policy (auto-executing if a single legal move exists, otherwise forfeiting the roll/turn).

### Key Entities

- **Match**: Represents an active or saved game session, including the Standard, African, or Custom ruleset and its active options, play mode (`Single-Device` or `LAN`), win condition (`Classic` or `Full Ranking`), turn state machine status, current player index, current die value, consecutive-6 counter, turn number, and winner/rankings.
- **Player**: Represents a participant (Human or AI, local or LAN peer), with unique ID, display name, assigned color, active/finished status, finished pawn count, and (in African Ludo) their Prison Camp.
- **Pawn**: Represents one of a player's 4 pieces, with unique ID, owner ID, color, state (`BASE`, `TRACK`, `PRISONER`, `HOME_PATH`, `FINISHED`), relative progress (`-1` to `56`), and optional captivity metadata (captor/prison camp ID).
- **Board Square**: Represents a position on the 52-square main track (with optional protected/star flag in Standard mode), a player's 5-square private home path, or the center finish zone, tracking occupying pawns and whether a blockade is currently active.
- **LAN Lobby**: Represents a local network session advertised by a host, containing host identity, room code/address, selected ruleset, connected player roster, and ready/started status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can launch the app and start a Single-Device pass-and-play match (in any of the three modes) in under 15 seconds.
- **SC-002**: Users on two or more iOS/Android devices on the same local Wi-Fi or hotspot can discover or join a LAN lobby and start playing within 30 seconds, with zero internet connectivity required.
- **SC-003**: 100% of game rule edge cases defined in `rules.md` (Standard Ludo) and `rules-ci.md` (African Ludo)—including 3 consecutive 6s, exact finish, protected squares, imprisonment, prisoner release, and blockades—execute deterministically with zero illegal state transitions.
- **SC-004**: In LAN mode, all connected devices reflect a player's die roll and pawn move within 500ms on a standard local Wi-Fi network, with zero state desynchronization between host and peers across a full match.
- **SC-005**: The board, bases, prison camps, stacked pawns/blockades, and dice controls render without overlap, clipping, or off-screen overflow across phone screens (from 5-inch phones) and tablet screens (up to 13-inch tablets) in both iOS and Android.
- **SC-006**: Rapid repeated taps during dice or pawn animations never produce duplicate rolls or double-moves (0% duplicate-action rate).
- **SC-007**: Interrupted Single-Device matches restore 100% of game state (pawn positions, prison camps, turn, and consecutive-6 count) when the app is reopened.

## Assumptions

- **Single-Device Pass-and-Play & AI**: Single-Device mode defaults to local pass-and-play for 2–4 humans, with optional AI seats (Easy, Normal, Hard) so solo users can also play.
- **LAN Transport Scope**: LAN multiplayer targets devices on the same local Wi-Fi subnet or mobile hotspot using local network discovery with a manual room-code / local IP fallback; internet-based remote matchmaking is out of scope for this release.
- **LAN Authority**: The host device serves as the authoritative rules engine and state source of truth during a LAN match; if the host permanently disconnects, the match ends gracefully rather than attempting host migration.
- **Default Win Mode**: Classic immediate-win mode (first player to finish 4 pawns wins) is the default for all three modes, with Full Ranking mode available as a match setup toggle.
- **Localization**: The initial UI supports English and French (matching the user prompt and French rule specifications), with clean separation of text strings for future languages.
- **Orientation Defaults**: Phones default to portrait orientation for ergonomic one-handed/pass-and-play use, while tablets support both portrait and landscape orientations with adaptive side panels.
