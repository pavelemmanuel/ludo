import AsyncStorage from '@react-native-async-storage/async-storage';
import { deserializeMatch, serializeMatch } from '../engine/serializer';
import { Match } from '../engine/types';
import { Language } from '../i18n/translations';
import { PAWN_STYLES, appearanceForBoard, parseAppearance } from '../ui/theme/appearance';
import type { Appearance, PawnStyle } from '../ui/theme/appearance';

const SAVED_MATCH_KEY = '@ludo_saved_single_device_match_v1';
const LANGUAGE_KEY = '@ludo_preferred_language_v1';
const FEEDBACK_SETTINGS_KEY = '@ludo_feedback_settings_v1';
const APPEARANCE_KEY = '@ludo_appearance_v1';
const PAWN_STYLE_KEY = '@ludo_pawn_style_v1';
const PAWN_SPEED_KEY = '@ludo_pawn_speed_v1';

export type PawnSpeed = 'slow' | 'normal' | 'fast';
export const DEFAULT_PAWN_SPEED: PawnSpeed = 'normal';

export interface FeedbackSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
}

const DEFAULT_FEEDBACK_SETTINGS: FeedbackSettings = {
  sfxEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,
};

let memorySavedMatch: string | null = null;
let memoryLanguage: Language = 'fr';
let memoryAppearance: Appearance | null = null;
let appearanceWrite = Promise.resolve();
let memoryPawnSpeed: PawnSpeed = DEFAULT_PAWN_SPEED;
let memoryFeedbackSettings: FeedbackSettings = { ...DEFAULT_FEEDBACK_SETTINGS };

export async function saveSingleDeviceMatch(match: Match): Promise<void> {
  if (match.playMode !== 'SINGLE_DEVICE') return;
  const raw = serializeMatch(match);
  memorySavedMatch = raw;
  try {
    await AsyncStorage.setItem(SAVED_MATCH_KEY, raw);
  } catch {
    // Fallback to in-memory store
  }
}

export async function loadSavedSingleDeviceMatch(): Promise<Match | null> {
  try {
    const raw = (await AsyncStorage.getItem(SAVED_MATCH_KEY)) ?? memorySavedMatch;
    if (!raw) return null;
    const match = deserializeMatch(raw);
    if (match.status === 'GAME_OVER') return null;
    return match;
  } catch {
    return null;
  }
}

export async function clearSavedSingleDeviceMatch(): Promise<void> {
  memorySavedMatch = null;
  try {
    await AsyncStorage.removeItem(SAVED_MATCH_KEY);
  } catch {
    // Ignore
  }
}

export async function savePreferredLanguage(lang: Language): Promise<void> {
  memoryLanguage = lang;
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // Ignore
  }
}

export async function loadPreferredLanguage(): Promise<Language> {
  try {
    const val = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (val === 'en' || val === 'fr') return val;
  } catch {
    // Ignore
  }
  return memoryLanguage;
}

export function saveAppearance(appearance: Appearance): void {
  memoryAppearance = appearance;
  appearanceWrite = appearanceWrite
    .then(() => AsyncStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance)))
    .catch(() => {
      // The in-memory preference remains available.
    });
}

export async function loadAppearance(): Promise<Appearance> {
  if (memoryAppearance) return memoryAppearance;
  const classic = appearanceForBoard('classic');
  try {
    const raw = await AsyncStorage.getItem(APPEARANCE_KEY);
    const saved = raw ? parseAppearance(raw) : null;
    if (saved) return memoryAppearance ?? saved;
    const legacy = await AsyncStorage.getItem(PAWN_STYLE_KEY);
    if (legacy && PAWN_STYLES.includes(legacy as PawnStyle)) {
      return memoryAppearance ?? { ...classic, pawn: legacy as PawnStyle };
    }
  } catch {
    // Use the default preset when storage is unavailable.
  }
  return memoryAppearance ?? classic;
}

export async function savePawnSpeed(speed: PawnSpeed): Promise<void> {
  memoryPawnSpeed = speed;
  try {
    await AsyncStorage.setItem(PAWN_SPEED_KEY, speed);
  } catch {
    // Fallback to in-memory store
  }
}

export async function loadPawnSpeed(): Promise<PawnSpeed> {
  try {
    const saved = await AsyncStorage.getItem(PAWN_SPEED_KEY);
    if (saved === 'slow' || saved === 'normal' || saved === 'fast') return saved;
  } catch {
    // Fallback to in-memory store
  }
  return memoryPawnSpeed;
}

export async function saveFeedbackSettings(
  settings: FeedbackSettings
): Promise<void> {
  memoryFeedbackSettings = { ...settings };
  try {
    await AsyncStorage.setItem(FEEDBACK_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export async function loadFeedbackSettings(): Promise<FeedbackSettings> {
  try {
    const raw = await AsyncStorage.getItem(FEEDBACK_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      memoryFeedbackSettings = {
        sfxEnabled:
          typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
        musicEnabled:
          typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
        hapticsEnabled:
          typeof parsed.hapticsEnabled === 'boolean'
            ? parsed.hapticsEnabled
            : true,
      };
    }
  } catch {
    // Ignore
  }
  return { ...memoryFeedbackSettings };
}
