import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import {
  FeedbackSettings,
  loadFeedbackSettings,
  saveFeedbackSettings,
} from '../../storage/matchStorage';

export type SfxCueId =
  | 'ui_wood_tap'
  | 'ui_card_toggle'
  | 'ui_sheet_open'
  | 'ui_sheet_close'
  | 'ui_invalid'
  | 'dice_pickup'
  | 'dice_tumble'
  | 'dice_land'
  | 'dice_six_bonus'
  | 'peg_hop_step'
  | 'peg_land_final'
  | 'peg_yard_launch'
  | 'peg_safe_tile'
  | 'peg_home_finish'
  | 'capture_impact'
  | 'capture_knockback'
  | 'prison_lock'
  | 'prison_rescue_ready'
  | 'prison_release';

export type TransitionCueId =
  | 'menu_ambience'
  | 'match_start'
  | 'turn_change'
  | 'tension_sixes'
  | 'victory_fanfare';

export type HapticCueType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning';

export interface PlaySfxOptions {
  pitchJitter?: boolean;
  stepIndex?: number;
}

type SettingsListener = (settings: FeedbackSettings) => void;

class SoundAndHapticService {
  private settings: FeedbackSettings = {
    sfxEnabled: true,
    musicEnabled: true,
    hapticsEnabled: true,
  };
  private listeners = new Set<SettingsListener>();
  private audioCtx: AudioContext | null = null;
  private activeHopVoices = 0;
  private initialized = false;

  async preloadCoreSfx(): Promise<void> {
    if (!this.initialized) {
      this.initialized = true;
      const loaded = await loadFeedbackSettings();
      this.settings = loaded;
      this.notifyListeners();
    }
    this.ensureWebAudioContext();
  }

  getSettings(): FeedbackSettings {
    return { ...this.settings };
  }

  async updateSettings(patch: Partial<FeedbackSettings>): Promise<void> {
    this.settings = { ...this.settings, ...patch };
    this.notifyListeners();
    await saveFeedbackSettings(this.settings);
  }

  subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    const snap = this.getSettings();
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureWebAudioContext(): AudioContext | null {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        (window as unknown as { AudioContext?: typeof AudioContext })
          .AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctx) {
        try {
          this.audioCtx = new Ctx();
        } catch {
          return null;
        }
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  triggerHaptic(type: HapticCueType): void {
    if (!this.settings.hapticsEnabled) return;
    try {
      switch (type) {
        case 'light':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          break;
        case 'medium':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          break;
        case 'heavy':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          break;
        case 'selection':
          Haptics.selectionAsync().catch(() => {});
          break;
        case 'success':
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
          break;
        case 'warning':
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Warning
          ).catch(() => {});
          break;
      }
    } catch {
      // Safe no-op on unsupported platforms
    }
  }

  playSfx(cueId: SfxCueId, opts: PlaySfxOptions = {}): void {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureWebAudioContext();
    if (!ctx) return;

    // Polyphony cap for rapid peg_hop_step (max 3 simultaneous voices)
    if (cueId === 'peg_hop_step') {
      if (this.activeHopVoices >= 3) return;
      this.activeHopVoices += 1;
      setTimeout(() => {
        this.activeHopVoices = Math.max(0, this.activeHopVoices - 1);
      }, 70);
    }

    const jitter = opts.pitchJitter ? 0.94 + Math.random() * 0.12 : 1;
    const volJitter = opts.pitchJitter ? 0.9 + Math.random() * 0.2 : 1;
    const stepMult =
      cueId === 'peg_hop_step' && opts.stepIndex
        ? Math.pow(1.02, opts.stepIndex)
        : 1;
    const pitch = jitter * stepMult;

    switch (cueId) {
      case 'ui_wood_tap':
        this.playTone(ctx, 320 * pitch, 0.06, 'triangle', 0.14 * volJitter, 240);
        break;
      case 'ui_card_toggle':
        this.playTone(ctx, 480 * pitch, 0.045, 'sine', 0.11 * volJitter, 390);
        break;
      case 'ui_sheet_open':
        this.playTone(ctx, 240, 0.16, 'sine', 0.09, 340);
        break;
      case 'ui_sheet_close':
        this.playTone(ctx, 320, 0.13, 'sine', 0.08, 210);
        break;
      case 'ui_invalid':
        this.playTone(ctx, 180, 0.11, 'triangle', 0.16, 120);
        break;
      case 'dice_pickup':
        this.playTone(ctx, 620 * pitch, 0.055, 'sine', 0.09 * volJitter, 480);
        break;
      case 'dice_tumble':
        [0, 65, 135, 210].forEach((delay, idx) => {
          setTimeout(() => {
            this.playTone(
              ctx,
              (520 + idx * 45) * (0.94 + Math.random() * 0.12),
              0.04,
              'triangle',
              0.08,
              340
            );
          }, delay);
        });
        break;
      case 'dice_land':
        this.playTone(ctx, 420 * pitch, 0.085, 'triangle', 0.18 * volJitter, 190);
        break;
      case 'dice_six_bonus':
        this.playTone(ctx, 784, 0.28, 'sine', 0.12, 784);
        setTimeout(() => this.playTone(ctx, 1174, 0.24, 'sine', 0.09, 1174), 60);
        break;
      case 'peg_hop_step':
        this.playTone(ctx, 440 * pitch, 0.05, 'triangle', 0.12 * volJitter, 310);
        break;
      case 'peg_land_final':
        this.playTone(ctx, 340 * pitch, 0.09, 'triangle', 0.16, 220);
        break;
      case 'peg_yard_launch':
        this.playTone(ctx, 310, 0.14, 'sine', 0.14, 520);
        break;
      case 'peg_safe_tile':
        this.playTone(ctx, 660, 0.2, 'sine', 0.1, 660);
        break;
      case 'peg_home_finish':
        this.playTone(ctx, 523.25, 0.18, 'triangle', 0.14, 523.25);
        setTimeout(
          () => this.playTone(ctx, 783.99, 0.32, 'sine', 0.15, 783.99),
          110
        );
        break;
      case 'capture_impact':
        this.playTone(ctx, 150, 0.2, 'triangle', 0.24, 70);
        break;
      case 'capture_knockback':
        this.playTone(ctx, 480, 0.22, 'sine', 0.12, 180);
        break;
      case 'prison_lock':
        this.playTone(ctx, 210, 0.16, 'triangle', 0.16, 130);
        setTimeout(() => this.playTone(ctx, 920, 0.09, 'sine', 0.1, 780), 80);
        break;
      case 'prison_rescue_ready':
        this.playTone(ctx, 680, 0.16, 'sine', 0.09, 820);
        break;
      case 'prison_release':
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          setTimeout(() => this.playTone(ctx, freq, 0.16, 'sine', 0.12, freq), i * 80);
        });
        break;
    }
  }

  playTransition(transitionId: TransitionCueId): void {
    if (!this.settings.musicEnabled) return;
    const ctx = this.ensureWebAudioContext();
    if (!ctx) return;

    switch (transitionId) {
      case 'match_start':
        [261.63, 329.63, 392.0].forEach((freq, i) => {
          setTimeout(() => this.playTone(ctx, freq, 0.45, 'sine', 0.09, freq), i * 140);
        });
        break;
      case 'turn_change':
        this.playTone(ctx, 440, 0.14, 'sine', 0.06, 440);
        setTimeout(() => this.playTone(ctx, 523.25, 0.16, 'sine', 0.06, 523.25), 90);
        break;
      case 'tension_sixes':
        this.playTone(ctx, 196, 0.1, 'triangle', 0.11, 180);
        setTimeout(() => this.playTone(ctx, 185, 0.12, 'triangle', 0.11, 165), 110);
        break;
      case 'victory_fanfare':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          setTimeout(
            () => this.playTone(ctx, freq, 0.48, 'triangle', 0.14, freq),
            i * 150
          );
        });
        break;
      case 'menu_ambience':
        // Sparse gentle major pentatonic chord
        this.playTone(ctx, 261.63, 0.6, 'sine', 0.04, 261.63);
        break;
    }
  }

  private playTone(
    ctx: AudioContext,
    startFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    endFreq: number
  ): void {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, endFreq),
          now + durationSec
        );
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore audio scheduling errors
    }
  }
}

export const feedback = new SoundAndHapticService();

export function useFeedbackSettings(): {
  settings: FeedbackSettings;
  updateSettings: (patch: Partial<FeedbackSettings>) => void;
} {
  const [settings, setSettings] = useState<FeedbackSettings>(() =>
    feedback.getSettings()
  );

  useEffect(() => {
    feedback.preloadCoreSfx().then(() => {
      setSettings(feedback.getSettings());
    });
    return feedback.subscribe(setSettings);
  }, []);

  return {
    settings,
    updateSettings: (patch) => {
      feedback.updateSettings(patch);
    },
  };
}
