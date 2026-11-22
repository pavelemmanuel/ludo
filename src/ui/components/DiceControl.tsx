import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, Rect, Stop } from 'react-native-svg';
import { PlayerColor } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { feedback } from '../feedback/feedback';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';

interface DiceControlProps {
  diceValue: number | null;
  activeColor: PlayerColor;
  canRoll: boolean;
  isRolling: boolean;
  consecutiveSixes: number;
  statusMessage: string;
  onRoll: () => void;
  t: Translations;
  compact?: boolean;
  noLegalMovesTrigger?: number;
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

export const DiceControl: React.FC<DiceControlProps> = ({
  diceValue,
  activeColor,
  canRoll,
  isRolling,
  consecutiveSixes,
  statusMessage,
  onRoll,
  t,
  compact = false,
  noLegalMovesTrigger = 0,
}) => {
  const palette = PLAYER_PALETTES[activeColor];
  const [tumbleFace, setTumbleFace] = useState<number>(diceValue ?? 6);
  const dieSize = compact ? 52 : 60;

  const scaleX = useRef(new Animated.Value(1)).current;
  const scaleY = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotateDeg = useRef(new Animated.Value(0)).current;
  const shadowScale = useRef(new Animated.Value(1)).current;
  const shadowOpacity = useRef(new Animated.Value(0.38)).current;
  const sixHaloScale = useRef(new Animated.Value(1)).current;
  const sixHaloOpacity = useRef(new Animated.Value(0)).current;
  const breatheAnim = useRef(new Animated.Value(1)).current;

  // Subtle idle breathe when canRoll
  useEffect(() => {
    if (!canRoll || isRolling) {
      breatheAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1.05,
          duration: 800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breatheAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [canRoll, isRolling, breatheAnim]);

  // Physics-style tumble sequence (~480ms) when isRolling becomes true
  useEffect(() => {
    if (!isRolling) {
      setTumbleFace(diceValue ?? 6);
      return;
    }

    feedback.triggerHaptic('medium');
    feedback.playSfx('dice_pickup', { pitchJitter: true });
    setTimeout(() => feedback.playSfx('dice_tumble'), 60);

    const faceInterval = setInterval(() => {
      setTumbleFace(Math.floor(Math.random() * 6) + 1);
    }, 55);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(scaleX, { toValue: 0.9, duration: 70, useNativeDriver: true }),
        Animated.timing(scaleY, { toValue: 0.85, duration: 70, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 4, duration: 70, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(translateY, { toValue: -28, duration: 160, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(translateX, { toValue: 8, duration: 160, useNativeDriver: true }),
        Animated.timing(rotateDeg, { toValue: 24, duration: 160, useNativeDriver: true }),
        Animated.timing(shadowScale, { toValue: 0.6, duration: 160, useNativeDriver: true }),
        Animated.timing(shadowOpacity, { toValue: 0.15, duration: 160, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(translateX, { toValue: 0, duration: 140, useNativeDriver: true }),
        Animated.timing(rotateDeg, { toValue: -8, duration: 140, useNativeDriver: true }),
        Animated.timing(shadowScale, { toValue: 1.1, duration: 140, useNativeDriver: true }),
        Animated.timing(shadowOpacity, { toValue: 0.45, duration: 140, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(scaleX, { toValue: 1.14, duration: 55, useNativeDriver: true }),
        Animated.timing(scaleY, { toValue: 0.82, duration: 55, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(scaleX, { toValue: 1, duration: 80, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
        Animated.timing(scaleY, { toValue: 1, duration: 80, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
        Animated.timing(rotateDeg, { toValue: 0, duration: 80, useNativeDriver: true }),
        Animated.timing(shadowScale, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(shadowOpacity, { toValue: 0.38, duration: 80, useNativeDriver: true }),
      ]),
    ]).start(() => {
      clearInterval(faceInterval);
      setTumbleFace(diceValue ?? 6);
    });

    return () => clearInterval(faceInterval);
  }, [isRolling]);

  // Six-glow effect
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
    <View style={[styles.controlContainer, compact && styles.controlContainerCompact]}>
      {/* Left: 3D Blue Dice + Reaction Emoji */}
      <View style={styles.diceGroup}>
        {/* Die Well */}
        <View style={styles.dieSocket}>
          {/* Shadow */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.dieShadow,
              {
                width: dieSize - 2,
                transform: [{ scale: shadowScale }],
                opacity: shadowOpacity,
              },
            ]}
          />

          {/* Halo on 6 */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.sixHalo,
              {
                width: dieSize + 12,
                height: dieSize + 12,
                transform: [{ scale: sixHaloScale }],
                opacity: sixHaloOpacity,
              },
            ]}
          />

          {/* 3D Royal Blue Dice Cube */}
          <Pressable
            disabled={!canRoll || isRolling}
            onPress={onRoll}
            style={{ opacity: canRoll || isRolling ? 1 : 0.85 }}
          >
            <Animated.View
              style={[
                styles.die3DWrapper,
                {
                  width: dieSize,
                  height: dieSize + 4,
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
                  styles.dieBottomExtrusion,
                  { width: dieSize, height: dieSize },
                ]}
              />

              {/* Die Front Face (Royal Blue Gradient with Crisp White Pips) */}
              <View
                style={[
                  styles.dieFrontFace,
                  { width: dieSize, height: dieSize },
                ]}
              >
                <Svg width={dieSize - 4} height={dieSize - 4} viewBox="0 0 60 60">
                  <Defs>
                    {/* Royal Blue Face Gradient matching reference image */}
                    <SvgGrad id="blueDiceGrad" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0%" stopColor="#3B82F6" />
                      <Stop offset="40%" stopColor="#1D65D8" />
                      <Stop offset="100%" stopColor="#144CB8" />
                    </SvgGrad>

                    <SvgGrad id="whitePipGrad" x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0%" stopColor="#FFFFFF" />
                      <Stop offset="100%" stopColor="#E2E8F0" />
                    </SvgGrad>
                  </Defs>

                  {/* Rounded blue cube surface */}
                  <Rect
                    x={0}
                    y={0}
                    width={60}
                    height={60}
                    rx={13}
                    fill="url(#blueDiceGrad)"
                  />

                  {/* Inner shine highlight at top edge */}
                  <Path
                    d="M 12 4 L 48 4 Q 56 4 56 12 L 56 16 Q 48 10 12 10 Q 4 10 4 16 L 4 12 Q 4 4 12 4 Z"
                    fill="#FFFFFF"
                    opacity={0.35}
                  />

                  {/* Render 3D White Pips */}
                  {[0, 1, 2].map((r) =>
                    [0, 1, 2].map((c) => {
                      const hasPip = pips.some(([pr, pc]) => pr === r && pc === c);
                      if (!hasPip) return null;
                      const cx = 14 + c * 16;
                      const cy = 14 + r * 16;
                      return (
                        <React.Fragment key={`pip_${r}_${c}`}>
                          {/* Pip shadow */}
                          <Circle cx={cx} cy={cy + 1} r={5} fill="#0D3580" opacity={0.6} />
                          {/* Pip white face */}
                          <Circle cx={cx} cy={cy} r={4.8} fill="url(#whitePipGrad)" />
                          {/* Pip tiny specular catchlight */}
                          <Circle cx={cx - 1.2} cy={cy - 1.2} r={1.5} fill="#FFFFFF" />
                        </React.Fragment>
                      );
                    })
                  )}
                </Svg>
              </View>
            </Animated.View>
          </Pressable>
        </View>

        {/* Reaction Emoji Button (Smiley face) */}
        <Pressable
          onPress={() => {
            feedback.playSfx('ui_wood_tap');
            feedback.triggerHaptic('selection');
          }}
          style={styles.emojiBtn}
        >
          <Text style={styles.emojiText}>😊</Text>
        </Pressable>
      </View>

      {/* Center: Status Message & Streak */}
      <View style={styles.centerStatusCol}>
        <View style={styles.streakRow}>
          <View style={[styles.playerTag, { backgroundColor: palette.primary }]}>
            <Text style={styles.playerTagText}>
              {palette.symbol} {t.colorNames[activeColor]}
            </Text>
          </View>
          {consecutiveSixes > 0 && (
            <View style={styles.streakPill}>
              <Text style={styles.streakPillText}>
                {consecutiveSixes === 1 ? '6!' : '6+6!'}
              </Text>
            </View>
          )}
        </View>
        <Text style={styles.statusLabel} numberOfLines={1}>
          {statusMessage}
        </Text>
      </View>

      {/* Right: The Chunky White "Go" Button from Reference Image! */}
      <Pressable
        disabled={!canRoll || isRolling}
        onPress={onRoll}
        style={({ pressed }) => [
          styles.goBtn,
          canRoll ? styles.goBtnActive : styles.goBtnDisabled,
          pressed && canRoll && styles.goBtnPressed,
        ]}
      >
        <Text
          style={[
            styles.goBtnText,
            canRoll ? styles.goBtnTextActive : styles.goBtnTextDisabled,
          ]}
        >
          {isRolling ? '...' : 'Go'}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  controlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#162C6E',
    borderRadius: 20,
    borderWidth: 2,
    borderTopColor: '#3B82F6',
    borderLeftColor: '#2563EB',
    borderRightColor: '#1D4ED8',
    borderBottomWidth: 4,
    borderBottomColor: '#0E1E4F',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  controlContainerCompact: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  diceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dieSocket: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dieShadow: {
    position: 'absolute',
    bottom: -4,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  sixHalo: {
    position: 'absolute',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 215, 0, 0.45)',
  },
  die3DWrapper: {
    position: 'relative',
  },
  dieBottomExtrusion: {
    position: 'absolute',
    bottom: -4,
    borderRadius: 14,
    backgroundColor: '#0F3B8F',
  },
  dieFrontFace: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  emojiBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFD54F',
    borderWidth: 1.5,
    borderColor: '#FFA000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  emojiText: {
    fontSize: 20,
  },
  centerStatusCol: {
    flex: 1,
    paddingHorizontal: 6,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  playerTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  playerTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  streakPill: {
    backgroundColor: '#FFB800',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  streakPillText: {
    color: '#1E293B',
    fontSize: 10,
    fontWeight: '900',
  },
  statusLabel: {
    color: '#E0E7FF',
    fontSize: 12,
    fontWeight: '700',
  },
  // The Chunky White "Go" Button from Reference Image
  goBtn: {
    minWidth: 70,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 5,
  },
  goBtnActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#F1F5F9',
    borderRightColor: '#CBD5E1',
    borderBottomWidth: 4,
    borderBottomColor: '#94A3B8',
  },
  goBtnDisabled: {
    backgroundColor: '#334155',
    borderWidth: 1.5,
    borderColor: '#475569',
    borderBottomWidth: 3,
    borderBottomColor: '#1E293B',
    opacity: 0.65,
  },
  goBtnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 1.5,
  },
  goBtnText: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  goBtnTextActive: {
    color: '#1E293B',
  },
  goBtnTextDisabled: {
    color: '#94A3B8',
  },
});
