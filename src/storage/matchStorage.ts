import AsyncStorage from '@react-native-async-storage/async-storage';
import { deserializeMatch, serializeMatch } from '../engine/serializer';
import { Match } from '../engine/types';
import { Language } from '../i18n/translations';

const SAVED_MATCH_KEY = '@ludo_saved_single_device_match_v1';
const LANGUAGE_KEY = '@ludo_preferred_language_v1';
const FEEDBACK_SETTINGS_KEY = '@ludo_feedback_settings_v1';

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
