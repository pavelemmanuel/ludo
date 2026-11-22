# UI Craft & Mock Interaction Rules — Tactile Indie Tabletop

This document defines the **exact build rules** and **mock interactions** for the 5 core visual systems (**Board**, **Menu**, **Dice**, **Tokens**, and **Prison Areas**) so they can be built, tuned, and felt independently of the full game engine.

> **Reference:** [art-style.md](file:///home/pavel/luma/ludo/docs/art-style.md) for color hexes, materials, and the top-left `135°` light source.

---

## 1. Board (`LudoBoard`)

### Visual & Layout Rules
1. **Walnut Tray Frame:**
   - Wrap the `15×15` grid in a rounded walnut outer frame (`borderRadius: 20`, padding `10–12px`, `#3B261A` base, `#573928` top-left highlight border, `#24160E` 4px bottom shadow lip).
   - Add a `1.5px` recessed inner groove (`#1E120B`) between the walnut tray and the `#F7F3E9` ivory board.
2. **Track & Grid:**
   - Tile background: `#F7F3E9` matte ivory with `1px` `#D5CCB9` hairlines (never stark `#FFFFFF` or harsh `#334155`).
   - **Safe Star Tiles:** Soft warm-gold tint (`#EFE6D2`) with a crisp `react-native-svg` 5-point embossed star (`#C4B28F`), or colored enamel tint on player start squares.
   - **Home-Stretch Lanes:** Colored with the player's **Soft Tint** (`#FBE3E3`, `#E0F2EB`, `#FDF2DC`, `#E1ECFB`) and a subtle directional chevron SVG at the entry square.
3. **Home Yards (The 4 Corners):**
   - Colored enamel outer border (`8px` inset) framing a recessed `#F7F3E9` pocket (`borderRadius: 14`).
   - Inside each pocket, render **4 carved circular peg sockets** (recessed inner shadow: `#DDD4C3` fill, `1.5px` top-edge dark inner arc, bottom-edge `#FFFFFF` catchlight).
4. **Center Finish Goal:**
   - 4 crisp SVG triangles in player enamel colors meeting at a **brushed brass center medallion** (`#D9A441` with `#F5CF7B` rim).

### Mock Interactions (No Full Game Required)
- **Destination Pulse:** Tapping any track tile toggles a warm brass/emerald "legal target" ring on that tile so you can verify tile spacing and readability.
- **Pawn Hop Preview:** Tapping a mock pawn on the board triggers a **3-tile arc hop** along the track (vertical lift + shadow shrink during flight + `ImpactFeedbackStyle.Light` on land).
- **Center Medallion Tap:** Tapping the center goal triggers a brief brass shimmer/pulse to test win-state feedback.

---

## 2. Menu (`HomeScreen` & Shared Chrome)

### Visual & Layout Rules
1. **Universal Tabletop Canvas:**
   - Every menu screen sits on the **emerald baize felt gradient** (`#16332A` → `#0B1B16`), never flat `#090D18`.
2. **Home Centerpiece Crest:**
   - Replace plain text headers with a **walnut & brass title plaque**: `LUDO` in bold warm-cream/gold display type, flanked by 2 decorative SVG sculpted pegs and a tilted ivory die.
3. **Tactile 3D-Lipped Buttons:**
   - Primary CTA (e.g., *Play Local*): Brass-gold (`#D9A441`) face, `#F5CF7B` 1px top highlight, `#9E701F` 4px bottom lip.
   - Secondary CTA (e.g., *LAN*, *Rules*): Cream cardstock (`#F4EFE4`) or walnut (`#3B261A`) with matching 3–4px darker bottom lip.
   - **Press Rule:** On press, `translateY(+2.5px)` and reduce bottom lip by `2.5px`—so the button physically sinks into the table.
4. **Cardstock Sheets (Setup / Lobby / Rules):**
   - Group settings on warm cream cards (`#F4EFE4`, `#DDD4C3` border, subtle drop shadow) with espresso ink (`#2A211B`) and muted taupe (`#7A6F64`) labels.

### Mock Interactions
- **Button Press Feel:** All primary/secondary buttons depress physically with `ImpactFeedbackStyle.Light` haptic feedback.
- **Segmented Pill Toggle:** Language / Player Count / Ruleset pills slide or snap cleanly between recessed felt slot and raised cream/brass active pill.
- **Mock "Resume Match" Banner:** Toggleable preview of the saved-match brass-trimmed plaque sliding in at the top of the menu.

---

## 3. Dice (`DiceControl`)

### Visual & Layout Rules
1. **Ivory Cube Geometry:**
   - Warm ivory body (`#FCF9F2`), `borderRadius: 14`, `1px` `#FFFDF9` top-left highlight, and a **4px `#D8CEBC` 3D bottom lip**.
   - Docked inside a small **walnut & brass dice tray** with an active-player color ring when it's your turn to roll.
2. **Recessed Pips:**
   - Render pips as `react-native-svg` circles in dark espresso (`#2A211B`)—or crimson (`#D9383A`) for the `1` pip—each with a tiny top-edge inner shadow and bottom catchlight so they look drilled into ivory.
3. **Consecutive Sixes Indicator:**
   - Up to 3 small **brass pip dots** below the die that light up as sixes are rolled (no raw `6×2` debug text).

### Mock Interactions
- **Tap-to-Roll Cycle:**
  - Tapping the die triggers a `380ms` tumble sequence (quick scale/rotation wobble + cycling intermediate faces + `ImpactFeedbackStyle.Medium` on release).
  - Settles onto a random `1–6` face with a crisp `1.08 → 1.0` settle bounce and `ImpactFeedbackStyle.Light`.
- **State Toggles (Sandbox Controls):**
  - `canRoll` (bright brass halo + subtle idle breathe), `locked/waiting` (dimmed, resting), and `six-streak` (lights up 1/2/3 brass streak dots).

---

## 4. Tokens (`PawnToken`)

### Visual & Layout Rules
1. **Classic Sculpted Ludo Peg (`react-native-svg`):**
   - **Ground Shadow:** Soft dark ellipse (`rgba(20, 14, 10, 0.35)`) offset slightly bottom-right beneath the base.
   - **Silhouette:** Flared circular base → tapered waist/collar → spherical dome head.
   - **Shading:** 3-stop gradient using the player's `Highlight`, `Base`, and `Shade` tokens, plus a crisp **top-left crescent specular highlight** on the dome.
   - **Colorblind Emblem:** Subtle embossed geometric mark (`▲ ◆ ★ ●`) on the front of the base collar—integrated into the sculpt, not giant floating text.
2. **State Rules:**
   - **Idle:** Grounded on shadow (`scale: 1.0`).
   - **Selectable:** Lifted (`scale: 1.12`, shadow shifts down/expands slightly) + pulsing warm brass/cream halo ring under the base.
   - **Stacked (`count > 1`):** Clean brass pill badge (`#D9A441` / `#2A211B` bold tabular `×2`).
   - **Blockade:** Double-ringed brass collar + miniature SVG shield badge (replaces `🧱`).

### Mock Interactions
- **State Inspector Row:** Tap a token (or toggle chips) to cycle through `Idle → Selectable → Pressed → Stacked (×2) → Blockade`.
- **Tap Bounce:** Pressing a selectable token squashes briefly (`0.92`) and springs back (`1.12`) with `ImpactFeedbackStyle.Light`.

---

## 5. Prison Areas (`PrisonCamp`)

### Visual & Layout Rules
1. **Recessed "Captured Pieces" Tray:**
   - Styled as a **carved-in wooden/felt alcove** (darker `#10241D` felt well or `#261810` dark walnut recess) with a `1.5px` top inner shadow and subtle brass corner rivets.
   - Header: Owner's enamel color dot + compact label (e.g., *"Red's Camp"*), keeping the footprint compact so it never crowds the board.
2. **Prisoner Slots:**
   - Render up to 4 circular recessed sockets matching the yard sockets.
   - Empty slots show faint carved outlines; occupied slots hold the captured enemy's **sculpted `PawnToken`** (slightly smaller scale, desaturated/dimmed unless selectable for rescue/ransom).
3. **Rescue / Ransom Highlight:**
   - When a prisoner can be freed, its socket glows with a warm brass ring and the token lifts into its `Selectable` state.

### Mock Interactions
- **"Capture Enemy" Mock Button:** Drops a random enemy-colored sculpted peg into the next open prison socket with a scale-drop entrance and `ImpactFeedbackStyle.Medium`.
- **"Trigger Rescue" Mock Toggle:** Highlights a prisoner peg as selectable; tapping the prisoner pops it out of the camp with `NotificationFeedbackType.Success` and frees the socket.
- **"Clear Camp" Reset:** Empties all sockets back to the carved-felt idle state.

---

## Suggested Next Step: Interactive UI Sandbox
Rather than wiring everything into [GameScreen.tsx](file:///home/pavel/luma/ludo/src/ui/screens/GameScreen.tsx) at once, we can build a **Design Sandbox** (accessible from a dev toggle or button) containing:
1. Updated [tokens.ts](file:///home/pavel/luma/ludo/src/ui/theme/tokens.ts) with the Tabletop palette.
2. Upgraded `PawnToken`, `DiceControl`, `LudoBoard`, `PrisonCamp`, and a `TactileButton` primitive.
3. A single **UI Showcase / Mock Sandbox** screen where you can tap and test every mock interaction above before rolling it out to all 5 screens.
