# Art Style Bible — Tactile Indie Tabletop

> **North Star:** *Handcrafted Designer Board Game* (inspired by *Clubhouse Games*, *Two Dots*, and *Monument Valley*). Every screen should feel like you are sitting at a warm, well-lit wooden table playing a physical, heirloom-quality Ludo set—never a dark-mode utility app.

---

## 1. Core Pillars

1. **Physical Materiality**
   - **Tabletop:** Deep forest-emerald baize felt (`#132A23` → `#0B1A15`) or warm walnut wood (`#2C1E16`) as the universal world canvas across all screens.
   - **Board:** Matte warm-ivory cardstock/linen (`#F7F3E9`) framed inside a rounded dark-walnut wooden tray (`#3B261A`) with a subtle inner bevel.
   - **Pieces:** Glossy/satin lacquered wooden or enamel Ludo pegs—tactile, weighty, and grounded with contact shadows.
   - **Accents:** Brushed antique brass (`#D4A359` / `#F0C97D`) for active turns, blockades, trophies, and primary callouts.

2. **Single Consistent Light Source (Top-Left, ~135°)**
   - Every raised element (board tray, pawns, dice, buttons, player plaques) receives a subtle **top-left highlight** and a **bottom-right drop shadow**.
   - Every recessed element (yard pockets, prison camp tray, disabled slots) uses an **inner top shadow** and **bottom-edge catchlight**.

3. **Silhouette & Craft Over Text/Emoji**
   - Replace Unicode/emoji UI (`🧱`, raw `▲ ◆ ★ ●` text) with **custom `react-native-svg` vector craft**:
     - Sculpted classic Ludo peg silhouettes.
     - Crisp 5-point embossed stars for safe tiles.
     - Engraved directional arrows for home-stretch entries.
     - Brass shield/ring badges for blockades and stacked counts.

4. **Tactile "Game Juice" & Haptics**
   - Buttons have a **physical bottom lip** (3–4px darker base) and depress downward (`translateY(+2px)`) on press.
   - Pawns hop tile-by-tile with a slight vertical arc and shadow separation, plus a soft landing settle.
   - Pair key physical moments (dice release, pawn land, capture, blockade form, win) with `expo-haptics` (`Light`, `Medium`, `Success`).

---

## 2. Color System

### Environment & Surfaces
| Role | Hex | Usage |
|---|---|---|
| Felt Backdrop Top | `#16332A` | Radial/linear tabletop gradient top |
| Felt Backdrop Bottom | `#0B1B16` | Tabletop gradient bottom (vignette) |
| Walnut Frame | `#3B261A` | Board outer tray, primary wood plaques |
| Walnut Highlight / Lip | `#573928` / `#24160E` | Top bevel / bottom 3D shadow lip |
| Card / Plaque Surface | `#F4EFE4` | Warm cream cards for Setup, Rules, Lobby |
| Card Subtle Border | `#DDD4C3` | Soft cardstock edge |
| Board Ivory | `#F7F3E9` | Main track tiles & yard inner pockets |
| Board Grid Line | `#D5CCB9` | Crisp, low-contrast tile dividers |
| Text Primary (on Dark) | `#FAF6EC` | Warm cream text on felt/walnut |
| Text Primary (on Cream) | `#2A211B` | Espresso ink on cream cards/board |
| Text Muted | `#7A6F64` | Secondary labels, captions |
| Brass Gold | `#D9A441` | Active turn ring, crown, primary CTA |
| Brass Highlight | `#F5CF7B` | Specular edge on brass elements |

### Player Enamel Colors (Warm, Saturated, Harmonious on Ivory & Felt)
Each player color needs 4 tokens for 3D-shaded SVG rendering:
- **RED (Crimson Lacquer):** Base `#D9383A`, Highlight `#FF7A7C`, Shade `#8C1B1D`, Soft Tint `#FBE3E3`
- **GREEN (Botanical Jade):** Base `#2A8C6B`, Highlight `#5CC49F`, Shade `#15543F`, Soft Tint `#E0F2EB`
- **YELLOW (Saffron Amber):** Base `#E6A12E`, Highlight `#FFD166`, Shade `#996210`, Soft Tint `#FDF2DC`
- **BLUE (Cobalt Enamel):** Base `#2D74DA`, Highlight `#6BA8FF`, Shade `#164285`, Soft Tint `#E1ECFB`

*(Colorblind accessibility shapes remain subtly embossed on the pawn base or collar so they read as intentional craftsmanship rather than debug labels.)*

---

## 3. Component Craft Specifications

### `PawnToken` (Classic Sculpted Ludo Peg)
- **Geometry (`react-native-svg`):**
  - Elliptical ground contact shadow underneath (`rgba(20, 14, 10, 0.35)`).
  - Flared circular base -> tapered waist -> rounded dome head.
  - Top-left crescent specular highlight on the dome + subtle rim highlight on the base.
- **States:**
  - **Selectable:** Gentle scale-up (`1.12x`), pulsing warm brass/white halo ring beneath the base, elevated shadow.
  - **Stacked (`count > 1`):** Clean brass pill badge with crisp tabular numeral (`×2`).
  - **Blockade:** Double-ringed brass collar or miniature shield badge (replacing `🧱`).

### `LudoBoard`
- **Outer Tray:** Thick rounded walnut frame (`borderRadius: 20`) with a subtle inner shadow separating the wood tray from the `#F7F3E9` ivory board.
- **Home Yards:** Colored enamel outer frame with a recessed ivory pocket holding 4 circular peg sockets (subtle inner shadow so empty sockets look carved into the board).
- **Safe Tiles:** Soft cream-gold tint with a clean vector star (`#C9B99A` or colored on start tiles).
- **Center Home Goal:** 4 crisp colored triangles meeting at a subtle brass center medallion.

### `DiceControl`
- **Die Body:** Warm ivory rounded cube (`#FCF9F2`) with a 3D bottom lip (`#D8CEBC`), crisp corner radius, and recessed dark-espresso pips (`#2A211B`)—each pip with a tiny top-edge inner shadow.
- **Rolling State:** Quick tumble/bounce animation with motion blur feel and haptic tick; settles with a crisp shadow snap.

### `PlayerPanel` & `PrisonCamp`
- **PlayerPanel:** Compact walnut-and-brass nameplate plaque. Active player gets a warm brass border glow and subtle lift; inactive players sit calmly on the felt.
- **PrisonCamp:** Styled as a recessed wooden/felt "captured pieces" tray next to the board rather than a generic card.

---

## 4. Screen Cohesion Plan

1. **HomeScreen:** Full emerald-felt tabletop backdrop, custom illustrated **LUDO** wooden/brass title crest with two resting sculpted pawns and a die, chunky 3D-lipped **Play Local**, **LAN Multiplayer**, and **Rules** buttons.
2. **MatchSetupScreen & LanLobbyScreen:** Cream cardstock sheets pinned onto the felt tabletop, tactile segmented controls for player count / AI / custom prison rules, color-enamel player chips.
3. **GameScreen:** Uncluttered felt table framing the walnut-trimmed board, compact player plaques in corners, tactile die dock, and clean modal/drawer overlays in matching cream/walnut style.
4. **RulesScreen:** Styled like a printed designer rulebook booklet (cream paper, clear section dividers, mini SVG diagram icons).
