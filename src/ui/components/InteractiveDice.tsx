import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGrad,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { PlayerColor } from '../../engine/types';
import { feedback } from '../feedback/feedback';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';

interface InteractiveDiceProps {
  color: PlayerColor;
  diceValue: number | null;
  isRolling: boolean;
  canRoll: boolean;
  onRoll?: () => void;
  size?: number;
  accessibilityLabel?: string;
}

const PIP_LAYOUTS: Record<number, ReadonlyArray<[number, number]>> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ],
};

export const InteractiveDice: React.FC<InteractiveDiceProps> = ({
  color,
  diceValue,
  isRolling,
  canRoll,
  onRoll,
  size = 54,
  accessibilityLabel,
}) => {
  const palette = PLAYER_PALETTES[color];
  const useLightPips = color === 'RED';
  const faceGradientId = `dieFace-${color}`;
  const pipColor = useLightPips ? THEME.textOnDark : THEME.textOnCream;
  const [tumbleFace, setTumbleFace] = useState<number>(diceValue ?? 6);

  const scaleX = useRef(new Animated.Value(1)).current;
  const scaleY = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotateDeg = useRef(new Animated.Value(0)).current;
  const shadowScale = useRef(new Animated.Value(1)).current;
  const shadowOpacity = useRef(new Animated.Value(0.35)).current;
  const sixHaloScale = useRef(new Animated.Value(1)).current;
  const sixHaloOpacity = useRef(new Animated.Value(0)).current;
  const breatheAnim = useRef(new Animated.Value(1)).current;

  // Idle pulse when awaiting human roll
  useEffect(() => {
    if (!canRoll || isRolling) {
      breatheAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1.08,
          duration: 650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breatheAnim, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [canRoll, isRolling, breatheAnim]);

  // Rolling Physics Animation sequence
  useEffect(() => {
    if (!isRolling) {
      setTumbleFace(diceValue ?? 6);
      return;
    }

    feedback.triggerHaptic('medium');
    feedback.playSfx('dice_pickup', { pitchJitter: true });
    setTimeout(() => feedback.playSfx('dice_tumble'), 50);

    const faceInterval = setInterval(() => {
      setTumbleFace(Math.floor(Math.random() * 6) + 1);
    }, 45);

    Animated.sequence([
      // 1. Anticipation squash
      Animated.parallel([
        Animated.timing(scaleX, { toValue: 1.12, duration: 60, useNativeDriver: true }),
        Animated.timing(scaleY, { toValue: 0.82, duration: 60, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 3, duration: 60, useNativeDriver: true }),
      ]),
      // 2. Launch up with rotation
      Animated.parallel([
        Animated.timing(translateY, { toValue: -28, duration: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(translateX, { toValue: 6, duration: 150, useNativeDriver: true }),
        Animated.timing(rotateDeg, { toValue: 24, duration: 150, useNativeDriver: true }),
        Animated.timing(shadowScale, { toValue: 0.55, duration: 150, useNativeDriver: true }),
        Animated.timing(shadowOpacity, { toValue: 0.15, duration: 150, useNativeDriver: true }),
        Animated.timing(scaleX, { toValue: 0.95, duration: 150, useNativeDriver: true }),
        Animated.timing(scaleY, { toValue: 1.05, duration: 150, useNativeDriver: true }),
      ]),
      // 3. Drop down
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 130, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(translateX, { toValue: 0, duration: 130, useNativeDriver: true }),
        Animated.timing(rotateDeg, { toValue: -6, duration: 130, useNativeDriver: true }),
        Animated.timing(shadowScale, { toValue: 1.15, duration: 130, useNativeDriver: true }),
        Animated.timing(shadowOpacity, { toValue: 0.45, duration: 130, useNativeDriver: true }),
      ]),
      // 4. Impact squash
      Animated.parallel([
        Animated.timing(scaleX, { toValue: 1.18, duration: 50, useNativeDriver: true }),
        Animated.timing(scaleY, { toValue: 0.8, duration: 50, useNativeDriver: true }),
      ]),
      // 5. Settle
      Animated.parallel([
        Animated.timing(scaleX, { toValue: 1, duration: 90, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
        Animated.timing(scaleY, { toValue: 1, duration: 90, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
        Animated.timing(rotateDeg, { toValue: 0, duration: 90, useNativeDriver: true }),
        Animated.timing(shadowScale, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(shadowOpacity, { toValue: 0.35, duration: 90, useNativeDriver: true }),
      ]),
    ]).start(() => {
      clearInterval(faceInterval);
      setTumbleFace(diceValue ?? 6);
    });

    return () => clearInterval(faceInterval);
  }, [isRolling]);

  // Radiating golden halo on rolling a 6
  useEffect(() => {
    if (diceValue === 6 && !isRolling) {
      feedback.playSfx('dice_six_bonus');
      feedback.triggerHaptic('heavy');
      sixHaloScale.setValue(1);
      sixHaloOpacity.setValue(0.9);
      Animated.parallel([
        Animated.timing(sixHaloScale, { toValue: 1.6, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(sixHaloOpacity, { toValue: 0, duration: 380, useNativeDriver: true }),
      ]).start();
    }
  }, [diceValue, isRolling]);

  const displayValue = isRolling ? tumbleFace : diceValue ?? 6;
  const pips = PIP_LAYOUTS[displayValue] || PIP_LAYOUTS[6];

  const rotateInterpolate = rotateDeg.interpolate({
    inputRange: [-30, 30],
    outputRange: ['-30deg', '30deg'],
  });

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Drop Shadow */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dieShadow,
          {
            width: size - 4,
            height: 8,
            transform: [{ scale: shadowScale }],
            opacity: shadowOpacity,
          },
        ]}
      />

      {/* 6 Halo */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.sixHalo,
          {
            width: size + 14,
            height: size + 14,
            borderRadius: (size + 14) / 2,
            transform: [{ scale: sixHaloScale }],
            opacity: sixHaloOpacity,
          },
        ]}
      />

      {/* Interactive Die Touch Surface */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={!canRoll || isRolling}
        onPress={onRoll}
        hitSlop={8}
        style={styles.pressable}
      >
        <Animated.View
          style={[
            styles.dieWrapper,
            {
              width: size,
              height: size + 4,
              transform: [
                { translateX },
                { translateY },
                { scale: breatheAnim },
                { scaleX },
                { scaleY },
                { rotate: rotateInterpolate },
              ],
            },
          ]}
        >
          {/* Bottom 3D bevel extrusion */}
          <View
            style={[
              styles.dieExtrusion,
              {
                width: size,
                height: size,
                borderRadius: Math.round(size * 0.24),
                backgroundColor: palette.dark,
              },
            ]}
          />

          <View
            style={[
              styles.dieFront,
              { width: size, height: size, borderRadius: Math.round(size * 0.24) },
            ]}
          >
            <Svg width={size} height={size} viewBox="0 0 60 60">
              <Defs>
                <SvgGrad id={faceGradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={useLightPips ? palette.primary : palette.light} />
                  <Stop offset="100%" stopColor={useLightPips ? palette.dark : palette.primary} />
                </SvgGrad>
              </Defs>

              <Rect
                x={0}
                y={0}
                width={60}
                height={60}
                rx={14}
                fill={`url(#${faceGradientId})`}
              />

              {/* Specular White Shine at Top Rim */}
              <Path
                d="M 12 4 L 48 4 Q 56 4 56 12 L 56 15 Q 48 9 12 9 Q 4 9 4 15 L 4 12 Q 4 4 12 4 Z"
                fill="#FFFFFF"
                opacity={0.36}
              />

              {/* Pips */}
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const hasPip = pips.some(([pr, pc]) => pr === r && pc === c);
                  if (!hasPip) return null;
                  const cx = 14 + c * 16;
                  const cy = 14 + r * 16;
                  return (
                    <React.Fragment key={`pip_${r}_${c}`}>
                      {/* Pip soft shadow */}
                      <Circle cx={cx} cy={cy + 1} r={5} fill="#000000" opacity={0.25} />
                      <Circle cx={cx} cy={cy} r={4.8} fill={pipColor} />
                      {/* Pip catchlight */}
                      <Circle cx={cx - 1.2} cy={cy - 1.2} r={1.5} fill="#FFFFFF" opacity={0.2} />
                    </React.Fragment>
                  );
                })
              )}
            </Svg>
          </View>
        </Animated.View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dieShadow: {
    position: 'absolute',
    bottom: -4,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  sixHalo: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 215, 0, 0.45)',
  },
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dieWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dieExtrusion: {
    position: 'absolute',
    bottom: -4,
  },
  dieFront: {
    overflow: 'hidden',
  },
});
