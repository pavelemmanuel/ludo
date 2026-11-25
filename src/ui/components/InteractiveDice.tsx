import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { PlayerColor } from '../../engine/types';
import { feedback } from '../feedback/feedback';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';
import {
  DEFAULT_DICE_FACE,
  DICE_LANDING_PROGRESS,
  DICE_TUMBLE_MS,
  getDiceRollFrame,
  PIP_LAYOUTS,
} from './diceGeometry';

import type { ControlStyle } from '../theme/appearance';

interface InteractiveDiceProps {
  controlStyle?: ControlStyle;
  color: PlayerColor;
  diceValue: number | null;
  previousDiceValue?: number;
  isRolling: boolean;
  showSixBonus?: boolean;
  canRoll: boolean;
  onRoll?: () => void;
  size?: number;
  accessibilityLabel?: string;
}

interface FacePaint {
  gradientId: string;
  light: string;
  dark: string;
  pip: string;
}

function FaceGradient({ paint }: { paint: FacePaint }) {
  return (
    <LinearGradient id={paint.gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
      <Stop offset="0%" stopColor={paint.light} />
      <Stop offset="100%" stopColor={paint.dark} />
    </LinearGradient>
  );
}

function FlatDiceFace({ size, value, paint }: { size: number; value: number; paint: FacePaint }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      <Defs><FaceGradient paint={paint} /></Defs>
      <Rect width={60} height={60} rx={12} fill={`url(#${paint.gradientId})`} />
      <Path
        d="M 12 4 L 48 4 Q 56 4 56 12 L 56 15 Q 48 9 12 9 Q 4 9 4 15 L 4 12 Q 4 4 12 4 Z"
        fill="#FFFFFF"
        opacity={0.3}
      />
      {PIP_LAYOUTS[value].map(([row, column]) => (
        <Circle
          key={`${row}-${column}`}
          cx={14 + column * 16}
          cy={14 + row * 16}
          r={4.8}
          fill={paint.pip}
        />
      ))}
    </Svg>
  );
}

function TumblingDice({ size, previous, result, paint }: {
  size: number;
  previous: number;
  result: number;
  paint: FacePaint;
}) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    let frame: number;
    const draw = (now: number) => {
      const next = Math.min(1, Math.max(0, (now - startedAt) / DICE_TUMBLE_MS));
      setProgress(next);
      if (next < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  const frame = getDiceRollFrame(previous, result, progress);
  if (progress <= 0.055 || progress >= 0.97) {
    const face = progress <= 0.055 ? previous : result;
    return (
      <View style={{ transform: [
        { translateX: -frame.drift * size / 2 },
        { translateY: -frame.lift * size / 2 },
      ] }}>
        <FlatDiceFace size={size} value={face} paint={paint} />
      </View>
    );
  }

  return (
    <Svg
      pointerEvents="none"
      width={size * 3}
      height={size * 3}
      viewBox="-60 -60 180 180"
      style={[styles.cube, { left: -size, top: -size }]}
    >
      <Defs><FaceGradient paint={paint} /></Defs>
      <Ellipse
        cx={30 - frame.drift * 24}
        cy={60}
        rx={24 - frame.lift * 9}
        ry={4}
        fill="#000000"
        opacity={0.23 - frame.lift * 0.18}
      />
      {frame.faces.map((face) => (
        <G key={face.number}>
          <Polygon
            points={face.points}
            fill={`url(#${paint.gradientId})`}
            stroke={paint.dark}
            strokeWidth={0.65}
            strokeLinejoin="round"
          />
          <Polygon
            points={face.points}
            fill={face.shade < 0 ? '#000000' : '#FFFFFF'}
            opacity={Math.min(0.4, Math.abs(face.shade) * 0.33)}
          />
          {face.pips.map((points, index) => (
            <Polygon key={index} points={points} fill={paint.pip} opacity={0.93} />
          ))}
        </G>
      ))}
    </Svg>
  );
}

export const InteractiveDice: React.FC<InteractiveDiceProps> = ({
  color,
  controlStyle = 'classic',
  diceValue,
  previousDiceValue,
  isRolling,
  showSixBonus = false,
  canRoll,
  onRoll,
  size = 54,
  accessibilityLabel,
}) => {
  const palette = PLAYER_PALETTES[color];
  const id = useId();
  const lightPips = color === 'RED';
  const controlPaint = {
    harbor: { light: '#C6F5EF', dark: '#53A5B4', pip: '#103747' },
    crest: { light: '#FFF1BC', dark: '#D4A968', pip: '#482744' },
    console: { light: '#FFFFFF', dark: '#B8CAD9', pip: '#142138' },
    meadow: { light: '#F0FFCC', dark: '#A6D263', pip: '#23492E' },
    sugar: { light: '#FFF1F0', dark: '#EF99AD', pip: '#6A283B' },
  };
  const paint = {
    gradientId: `die-face-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    light: lightPips ? palette.primary : palette.light,
    dark: lightPips ? palette.dark : palette.primary,
    pip: lightPips ? THEME.textOnDark : THEME.textOnCream,
    ...(controlStyle === 'classic' ? {} : controlPaint[controlStyle]),
  };

  const previous = previousDiceValue ?? DEFAULT_DICE_FACE;
  const displayValue = isRolling ? previous : diceValue ?? previous;
  const [reduceMotion, setReduceMotion] = useState(false);
  const sixHaloScale = useRef(new Animated.Value(1)).current;
  const sixHaloOpacity = useRef(new Animated.Value(0)).current;
  const rolledHere = useRef(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    }, () => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isRolling) return;
    rolledHere.current = true;
    feedback.triggerHaptic('medium');
    const tumble = setTimeout(() => feedback.playSfx('dice_tumble'), 80);
    const landing = setTimeout(
      () => feedback.playSfx('dice_land'),
      DICE_TUMBLE_MS * DICE_LANDING_PROGRESS,
    );
    return () => {
      clearTimeout(tumble);
      clearTimeout(landing);
    };
  }, [isRolling]);

  useEffect(() => {
    if (isRolling || !rolledHere.current) return;
    rolledHere.current = false;
    if (diceValue !== 6 || !showSixBonus) return;

    feedback.playSfx('dice_six_bonus');
    feedback.triggerHaptic('heavy');
    if (reduceMotion) return;
    sixHaloScale.setValue(1);
    sixHaloOpacity.setValue(0.65);
    const halo = Animated.parallel([
      Animated.timing(sixHaloScale, {
        toValue: 1.6, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true,
      }),
      Animated.timing(sixHaloOpacity, { toValue: 0, duration: 380, useNativeDriver: true }),
    ]);
    halo.start();
    return () => {
      halo.stop();
      sixHaloOpacity.setValue(0);
    };
  }, [diceValue, isRolling, reduceMotion, showSixBonus, sixHaloOpacity, sixHaloScale]);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.sixHalo, {
          width: size + 14,
          height: size + 14,
          borderRadius: (size + 14) / 2,
          transform: [{ scale: sixHaloScale }],
          opacity: sixHaloOpacity,
        }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ now: displayValue, min: 1, max: 6 }}
        accessibilityState={{ disabled: !canRoll || isRolling, busy: isRolling }}
        disabled={!canRoll || isRolling}
        onPress={onRoll}
        hitSlop={8}
        style={({ pressed }) => [
          styles.pressable,
          { width: size, height: size },
          pressed && !isRolling && !reduceMotion && styles.pressed,
        ]}
      >
        {isRolling && !reduceMotion && diceValue !== null ? (
          <TumblingDice size={size} previous={previous} result={diceValue} paint={paint} />
        ) : (
          <FlatDiceFace size={size} value={displayValue} paint={paint} />
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sixHalo: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 215, 0, 0.45)',
  },
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  cube: {
    position: 'absolute',
  },
});
