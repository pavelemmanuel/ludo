# Quickstart & Validation Guide: Mobile Ludo Game

**Feature**: `001-mobile-ludo-game`

## Prerequisites

- Node.js 20+ and npm (verified: Node `v26.12.1`)
- Expo CLI / Development Build (`expo-dev-client`) for iOS Simulator, Android Emulator, or physical devices (required for native LAN socket/mDNS modules)
- Two iOS/Android devices (phone or tablet) on the same local Wi-Fi or mobile hotspot for LAN verification

## 1. Headless Rules Engine Verification

Run the unit test suite covering [Standard Ludo](../../rules.md), [African Ludo](../../rules-ci.md), and [Custom Ludo](../../README.md#règles-personnalisables) without launching a simulator:

```bash
npm test
```

**Expected Outcome**:
- All Standard Ludo tests pass (8 protected squares, capture to base, 3-sixes penalty, exact finish, victory).
- All African Ludo tests pass (unprotected start/star squares, imprisonment in captor's camp, 2-pawn blockades blocking passage, landing, and exit, blockade dissolution, prisoner release on 6, forfeiting camp preservation, 0-capture win).
- Custom Ludo tests pass for combined rules, save migration, and LAN synchronization.
- AI and turn-timeout tests pass deterministically.

## 2. Single-Device Pass-and-Play (Phone & Tablet)

1. Start the Expo app on an iOS or Android phone/tablet.
2. Select **Single-Device** → choose **Standard Ludo**, 2–4 players → start match.
3. Verify portrait layout on phone (no scrolling/overlap) and landscape side-by-side panels on tablet.
4. Close and reopen the app mid-match → confirm **Resume Match** restores exact pawn positions, turn, and consecutive-6 count.

## 3. African Ludo Verification

1. Create a match with **African Ludo** selected.
2. Land on an opponent's pawn on a start or star square → confirm it moves to the captor's Prison Camp (`PRISONER`).
3. Stack 2 allied pawns on a main-track square → confirm opponent pawns cannot pass or land on it; move one away → confirm remaining pawn is capturable.
4. Roll a 6 while holding a prisoner → release one of your prisoners to its base. Roll another 6 to exit the base.

## 4. LAN Multiplayer Verification (No Internet)

1. Connect Device A (e.g., iPad) and Device B (e.g., Android phone) to the same Wi-Fi network or hotspot (with internet disabled if testing offline).
2. On Device A, choose **LAN Multiplayer → Host Game** and select a ruleset.
3. On Device B, open **LAN Multiplayer → Join Game** and tap the discovered lobby (or enter the displayed Room Code / IP).
4. Start the match and play turns → confirm state updates appear on both devices within 500ms, out-of-turn rolls are blocked, and disconnecting Device B past the grace period forfeits its pawns while preserving its Prison Camp in African Ludo.
