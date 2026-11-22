# Motion, Juice & Feedback Spec

This document defines the exact **animation timings, physics-style curves, visual effects, and haptic/feedback rules** for all 6 kinetic systems. All specs are designed to run smoothly on **React Native's built-in `Animated` API (`useNativeDriver: true`) + `expo-haptics`** (already in [package.json](file:///home/pavel/luma/ludo/package.json)) with no extra native dependencies required.

---

## 1. Dice Physics-Style Presentation

A die should feel like a weighted ivory cube tossed onto baize felt—never an instant number swap.

### Motion Sequence (`~480ms` total)
1. **Anticipation (`0–70ms`):**
   - Die compresses slightly (`scale: 1.0 → 0.88`, `translateY: 0 → +3px`) as if pressed against the felt before release.
   - Haptic: `ImpactFeedbackStyle.Light`.
2. **Airborne Tumble (`70–350ms`):**
   - **Lift & Shadow Separation:** Die scales up (`1.18x`) and shifts upward (`translateY: -14px`) while its ground shadow shrinks (`scale: 0.78`) and softens (`opacity: 0.22`).
   - **2.5D Tumble Illusion:** Combine `rotateZ` (`0° → 360°` or `±25°`oscillation) with subtle `scaleX` / `scaleY` skew-like wobble (`1.0 → 0.85 → 1.05`) to mimic a 3D cube tumbling.
   - **Face Cycling:** Cycle 4–5 intermediate random faces every `55ms` (slowing slightly near the end) before locking the final face at `350ms`.
3. **Impact & Damped Settle (`350–480ms`):**
   - Die drops back to `translateY: 0` with a brief landing squash (`scaleX: 1.10, scaleY: 0.90` for `45ms`), then springs to `1.0` (`friction: 6, tension: 140`).
   - Ground shadow snaps back to `scale: 1.0, opacity: 0.38`.
   - Haptic: `ImpactFeedbackStyle.Medium` on impact.
4. **Result States:**
   - **Rolled a `6`:** Brief warm-brass halo pulse (`scale: 1.0 → 1.25`, `opacity: 0.8 → 0`) + corresponding brass streak dot lights up.
   - **No Legal Moves:** Subtle horizontal shake (`±4px`, `180ms`) + soft dim before passing turn.

---

## 2. Token Movement (`PawnToken` Hop Physics)

Pawns should **hop tile-by-tile** along the track rather than teleporting or sliding linearly across unrelated squares.

### Tile-to-Tile Hop (`130ms` per tile, `20ms` overlap/pause)
For each step `(row_i, col_i) → (row_{i+1}, col_{i+1})`:
1. **X/Y Translation:** Smooth `Easing.inOut(Easing.quad)` across the tile delta.
2. **Parabolic Arc (Y-lift + Scale):**
   - Midpoint (`t = 0.5`): `translateY: -10px`, `scale: 1.14`.
   - Landing (`t = 1.0`): `translateY: 0`, brief `scaleY: 0.92` squash for `30ms`, then `1.0`.
3. **Ground Shadow Separation:**
   - At arc peak (`t = 0.5`), the peg's elliptical shadow stays on the board and shrinks slightly (`scale: 0.75, opacity: 0.22`), selling the height of the hop.
4. **Landing Cue:**
   - Haptic: `ImpactFeedbackStyle.Light` on each step (or on final landing for long 5–6 tile moves so it doesn't buzz excessively).
   - Final tile only: subtle `180ms` ivory/brass contact ripple ring expanding under the peg (`scale: 0.8 → 1.5, opacity: 0.5 → 0`).

### Special Movement Arcs
- **Base Yard → Start Square:** Longer single arc (`260ms`, `translateY: -22px` peak) with a slightly firmer `ImpactFeedbackStyle.Medium` landing.
- **Entering Home Finish Triangle:** Smooth glide-and-settle (`280ms`) into the center medallion + brass burst + `NotificationFeedbackType.Success`.

---

## 3. Capture Effects

Captures are the emotional peak of Ludo—they need crisp impact without slowing down gameplay.

### Sequence (`~420ms` total)
1. **Attacker Lunge (`0–120ms`):**
   - On the final hop onto an occupied enemy tile, the attacker arcs slightly higher (`-16px`) and lands with a decisive `1.18 → 0.94 → 1.0` stomp.
2. **Impact Beat (`120–200ms`):**
   - **Hit-Stop & Flash:** Crisp white/brass impact ring expands from the tile (`scale: 0.5 → 2.0`, `opacity: 0.9 → 0` over `220ms`).
   - **Micro Board Shake:** The `LudoBoard` tray nudges `±2.5px` horizontally and vertically (`140ms` damped decay).
   - **Haptic:** `ImpactFeedbackStyle.Heavy`.
3. **Defender Knockback (`140–420ms`):**
   - **Standard Rules:** Captured peg pops upward (`-24px`), spins (`rotateZ: 0 → 180°`), shrinks (`1.0 → 0.4`), and fades as it returns to its Home Yard socket (where it settles with a `0.5 → 1.0` spring).
   - **Custom Prison Rules:** Transitions directly into the **Prison Capture** arc below.

---

## 4. Prison Transitions (`PrisonCamp`)

In Custom Prison mode, captures and rescues should visibly connect the board to the recessed `PrisonCamp` alcoves.

### A. Capture into Prison (`~360ms`)
1. **Flight to Alcove:** Captured peg lifts off the board (`scale: 1.15`), arcs toward the captor's `PrisonCamp`, and shrinks to socket scale (`0.78`).
2. **Socket Lock-In:**
   - Peg drops into the next open carved socket with a brief `scale: 0.88 → 1.0` settle.
   - Subtle dark-brass/iron collar ring pulses once around the socket to signal confinement.
   - Haptic: `ImpactFeedbackStyle.Medium`.

### B. Rescue / Ransom Release (`~340ms`)
1. **Eligible State:** Rescuable prisoner pegs pulse with a warm brass ring and lift slightly (`scale: 1.08`).
2. **Release Pop:** On tap, the socket flashes warm gold, the peg pops upward (`translateY: -16px, scale: 1.2`), and arcs back onto the board's start/release tile.
3. **Haptic:** `NotificationFeedbackType.Success`.

---

## 5. Tactile & Sensory Feedback System

Create a single central helper (e.g., `src/ui/feedback/feedback.ts`) so every component triggers consistent, toggleable feedback:

| Event | Visual Cue | Haptic (`expo-haptics`) | Sound Hook (Future-Ready) |
|---|---|---|---|
| **3D Button Press** | `translateY(+2.5px)`, lip shrinks | `ImpactFeedbackStyle.Light` | `wood_tap_soft` |
| **Dice Release** | Squash → lift & tumble | `ImpactFeedbackStyle.Medium` | `dice_rattle` |
| **Dice Land** | Squash-settle + shadow snap | `ImpactFeedbackStyle.Light` | `dice_clack` |
| **Pawn Selectable** | Brass halo pulse + `1.12x` lift | `SelectionAsync` | `peg_hover` |
| **Pawn Hop / Land** | Parabolic arc + contact ripple | `ImpactFeedbackStyle.Light` | `peg_wood_tap` |
| **Capture Impact** | Impact ring + `±2.5px` tray shake | `ImpactFeedbackStyle.Heavy` | `capture_thud` |
| **Prison Lock / Rescue** | Socket pulse / brass pop | `Medium` / `Success` | `lock_clink` / `rescue_chime` |
| **Turn Change** | Plaque brass glow + banner slide | `SelectionAsync` | `turn_soft_chime` |
| **Match Win** | Center medallion burst | `NotificationFeedbackType.Success` | `victory_fanfare` |

*Include a `hapticsEnabled` boolean in settings/sandbox state so users can mute haptics cleanly.*

---

## 6. Screen Transitions

Keep all transitions fast (`220–320ms`), physical, and grounded on the emerald felt tabletop:

1. **Felt Canvas Persistence:**
   - The emerald baize felt backdrop stays anchored underneath all screens—only the **cardstock sheets**, **plaques**, and **board** animate in/out.
2. **Menu → Setup / LAN Lobby / Rules (Cardstock Slide):**
   - Outgoing sheet slides `-24px` + fades (`180ms`, `Easing.out(Easing.cubic)`).
   - Incoming cream cardstock sheet slides in `+28px → 0` + fades in (`240ms`, `Easing.out(Easing.cubic)`).
3. **Setup / Home → `GameScreen` (Board Unfold & Settle):**
   - Walnut board tray scales from `0.94 → 1.0` with opacity `0 → 1` (`280ms`, `Easing.out(Easing.back(1.1))`).
   - Corner `PlayerPanel` plaques and `DiceControl` tray stagger in `40ms` later (`translateY: 12px → 0`).
4. **Modals & Overlays (Multi-Action Picker / Pause / Victory):**
   - Dimmed felt scrim (`rgba(7, 16, 13, 0.65)`) fades in (`160ms`).
   - Cream/walnut modal card springs up (`scale: 0.92 → 1.0`, `translateY: 16px → 0`, `220ms`).
