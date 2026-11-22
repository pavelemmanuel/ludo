# Audio & Haptics Design Spec — Tactile Indie Tabletop

This document defines the **sound palette, cue catalog, musical transitions, vibration rules, and runtime audio architecture** for the game. Every sound should reinforce the physical tabletop world: **warm wood, baize felt, ivory, and brushed brass**—never harsh 8-bit beeps or sterile app clicks.

---

## 1. Sonic Aesthetic & Mixing Rules

- **Material Palette:**
  - **Wood & Felt:** Muted marimba, kalimba, wooden blocks, and soft felt thuds (warm low-mids, rolled-off highs above `8 kHz` so it never fatigues).
  - **Ivory & Brass:** Crisp ivory clacks for dice, gentle metallic/bell harmonics for brass highlights, safe tiles, and victory.
- **Anti-Fatigue Pitch Randomization:**
  - Any repeated sound (`peg_hop`, `dice_clack`, `ui_tap`) **must** apply `±6%` pitch variation (`playbackRate` between `0.94` and `1.06`) and `±10%` volume jitter so consecutive hops and rolls feel organic.
- **Concurrency & Ducking:**
  - Cap rapid `peg_hop` polyphony (overlap allowed, max 3 simultaneous voices) so a 6-tile hop sounds like a rhythmic *tap-tap-tap-tap-tap-tap* rather than mud.
  - Musical stingers (`victory_fanfare`, `match_start`) gently duck background ambience by `-6 dB` for `1.2s`.
- **Settings & Persistence:**
  - Separate toggles for **SFX**, **Music**, and **Vibration (Haptics)** stored in local settings (e.g., `AsyncStorage`), respected across all screens and the Mock UI Sandbox.

---

## 2. Cue Catalog

### A. UI Sounds
| Cue ID | Trigger | Sonic Character | Duration |
|---|---|---|---|
| `ui_wood_tap` | Tactile 3D button press | Warm, short muted wood block tap | `~60ms` |
| `ui_card_toggle` | Segmented pill / rule toggle | Crisp cardstock snap / soft brush | `~50ms` |
| `ui_sheet_open` | Modal / Setup / Rules sheet open | Soft felt-on-wood slide + subtle air | `~180ms` |
| `ui_sheet_close` | Modal / sheet dismiss | Reverse soft slide, lower pitch | `~140ms` |
| `ui_invalid` | Locked action / no-move bump | Dull low wooden knock (`180 Hz` thump) | `~110ms` |

### B. Dice Rolls
| Cue ID | Trigger | Sonic Character | Duration |
|---|---|---|---|
| `dice_pickup` | Finger press / roll start | Soft felt brush + light ivory click | `~70ms` |
| `dice_tumble` | Airborne tumble (`70–350ms`) | 3–4 rapid staggered ivory-on-felt/wood rattles | `~260ms` |
| `dice_land` | Impact settle (`350ms`) | Crisp, weighty ivory-on-baize-wood clack | `~90ms` |
| `dice_six_bonus` | Rolled a `6` | Subtle warm brass/bell shimmer layered over `dice_land` | `~320ms` |

### C. Footsteps (Token Hops)
| Cue ID | Trigger | Sonic Character | Duration |
|---|---|---|---|
| `peg_hop_step` | Each tile hop (`130ms` cadence) | Light hollow-wood peg tap; **pitch ascends `+2%` per consecutive step** in a move | `~55ms` |
| `peg_land_final` | Final tile of the move | Slightly fuller, grounded wood-on-board settle | `~95ms` |
| `peg_yard_launch` | Base Yard → Start Square | Soft upward *whoosh-pop* + crisp wood tap | `~160ms` |
| `peg_safe_tile` | Landing on a Star safe tile | Gentle warm chime harmonic layered softly | `~220ms` |
| `peg_home_finish` | Reaching Center Goal | Bright 2-note marimba/brass resolution | `~400ms` |

### D. Capture & Prison Release Effects
| Cue ID | Trigger | Sonic Character | Duration |
|---|---|---|---|
| `capture_impact` | Attacker lands on enemy | Deep felt/wood *thump* + crisp ivory knock (heavy impact) | `~220ms` |
| `capture_knockback` | Standard defender flies to yard | Quick descending wooden whistle/flutter + soft yard thud | `~260ms` |
| `prison_lock` | Defender lands in `PrisonCamp` | Solid wood drop + short muted iron/brass latch *clink* | `~240ms` |
| `prison_rescue_ready` | Prisoner becomes eligible | Soft brass shimmer cue | `~180ms` |
| `prison_release` | Prisoner freed / ransomed | Latch *pop* + uplifting 3-note ascending kalimba/brass arpeggio | `~380ms` |

---

## 3. Musical Transitions

Keep music **warm, acoustic, and sparse** (felt piano, marimba, light plucked strings) so it never competes with voice chat or room ambience in local pass-and-play:

| Transition | Musical Behavior | Duration |
|---|---|---|
| **Menu Ambience** | Gentle, slow-tempo acoustic/marimba loop (`70 BPM`, major pentatonic, low volume) with seamless crossfade | Loop |
| **Match Start (Board Unfold)** | Menu loop crossfades down; warm 3-chord acoustic swell resolves as the walnut board settles | `~1.2s` |
| **Turn Change** | Subtle, non-intrusive 2-note felt-piano/marimba interval (distinct pitch for human vs. AI turn) | `~300ms` |
| **Three-Sixes Penalty / Tension** | Brief muted low marimba double-tap when hitting 2+ sixes or danger | `~250ms` |
| **Match Victory** | Warm celebratory tabletop fanfare (marimba + brass bell + soft chord swell) | `~2.4s` |

---

## 4. Vibration & Haptics (`expo-haptics`)

Synchronize haptics **strictly with visual impact frames** (e.g., `350ms` when the die hits the board, `120ms` when a capture lands—not when the button is first tapped).

| Event | `expo-haptics` Call | Rule / Restraint |
|---|---|---|
| **Tactile Button / Toggle** | `impactAsync(Light)` | Fires on press-in (`translateY` down) |
| **Dice Release** | `impactAsync(Medium)` | Fires at start of tumble |
| **Dice Land** | `impactAsync(Light)` | Fires at impact frame (`350ms`); add `Notification(Success)` if `6` |
| **Pawn Hop** | `impactAsync(Light)` | On moves > 2 tiles, fire on **final landing only** to avoid buzz fatigue |
| **Capture Impact** | `impactAsync(Heavy)` | Fires on the `120ms` hit-stop frame |
| **Prison Lock-In** | `impactAsync(Medium)` | Fires when peg drops into `PrisonCamp` socket |
| **Prison Release / Home Finish** | `notificationAsync(Success)` | Fires as peg pops out / enters center medallion |
| **Invalid / Timeout Warning** | `notificationAsync(Warning)` | Fires on no-legal-moves shake or turn timer warning |

---

## 5. Runtime Architecture (Expo-Ready)

1. **Package Choice:**
   - Use **`expo-audio`** (or `expo-av`) for native iOS/Android low-latency preloaded `AudioPlayer` instances, with a clean Web Audio / HTML5 Audio fallback if running `expo start --web`.
   - Keep `expo-haptics` wrapped in a safe `try/catch` (since `expo-haptics` is a no-op on web/unsupported devices).
2. **Centralized `SoundAndHapticService` (`src/ui/feedback/feedback.ts`):**
   - `preloadCoreSfx()` on app boot so `ui_wood_tap`, `dice_land`, and `peg_hop_step` have zero first-play lag.
   - `playSfx(cueId, { pitchJitter?: boolean, stepIndex?: number })`
   - `playTransition(transitionId)`
   - `triggerHaptic(type)`
   - Respects `{ sfxEnabled, musicEnabled, hapticsEnabled }` flags globally.
