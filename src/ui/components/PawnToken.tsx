import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { PlayerColor } from '../../engine/types';
import { feedback } from '../feedback/feedback';
import { PLAYER_PALETTES } from '../theme/tokens';

interface PawnTokenProps {
  color: PlayerColor;
  size: number;
  count?: number;
  isSelectable?: boolean;
  isBlockade?: boolean;
  dimmed?: boolean;
  label?: string;
  onPress?: () => void;
}

export const PawnToken: React.FC<PawnTokenProps> = ({
  color,
  size,
  count = 1,
  isSelectable = false,
  isBlockade = false,
  dimmed = false,
  onPress,
}) => {
  const palette = PLAYER_PALETTES[color];
  const tokenSize = Math.max(18, size);
  const svgW = tokenSize;
  const svgH = Math.round(tokenSize * 1.25);

  const pulseAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isSelectable) {
      pulseAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isSelectable, pulseAnim]);

  const haloScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.35],
  });
  const haloOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 0.15],
  });
  const bobY = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3.5],
  });

  const gradId = `pawnGrad_${color}`;
  const headGradId = `pawnHeadGrad_${color}`;
  const baseGradId = `pawnBaseGrad_${color}`;

  return (
    <Pressable
      disabled={!isSelectable && !onPress}
      onPress={() => {
        if (!isSelectable && !onPress) return;
        feedback.playSfx('ui_wood_tap');
        feedback.triggerHaptic('selection');
        Animated.sequence([
          Animated.timing(pressScale, {
            toValue: 0.88,
            duration: 60,
            useNativeDriver: true,
          }),
          Animated.timing(pressScale, {
            toValue: 1,
            duration: 90,
            useNativeDriver: true,
          }),
        ]).start();
        onPress?.();
      }}
      style={[
        styles.tokenContainer,
        {
          width: svgW,
          height: svgH,
          opacity: dimmed ? 0.45 : 1,
        },
      ]}
    >
      {/* Animated Pulsing Ring when Selectable */}
      {isSelectable && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.selectionHalo,
            {
              width: svgW * 1.25,
              height: svgW * 1.25,
              borderRadius: (svgW * 1.25) / 2,
              backgroundColor: palette.glow,
              borderColor: '#FFFFFF',
              transform: [{ scale: haloScale }],
              opacity: haloOpacity,
            },
          ]}
        />
      )}

      {/* 3D Glossy Cartoon Pawn SVG */}
      <Animated.View
        style={{
          transform: [{ scale: pressScale }, { translateY: isSelectable ? bobY : 0 }],
        }}
      >
        {/* Downward indicator arrow when selectable */}
        {isSelectable && (
          <View style={styles.beaconWrap}>
            <View style={[styles.beaconPill, { backgroundColor: '#FFD700', borderColor: '#FFFFFF' }]}>
              <Text style={styles.beaconArrowText}>▼</Text>
            </View>
          </View>
        )}
        <Svg width={svgW} height={svgH} viewBox="0 0 100 125">
          <Defs>
            {/* Linear gradient for pawn body */}
            <SvgLinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={palette.light} />
              <Stop offset="45%" stopColor={palette.primary} />
              <Stop offset="100%" stopColor={palette.dark} />
            </SvgLinearGradient>

            {/* Radial gradient for glossy 3D head sphere */}
            <RadialGradient id={headGradId} cx="35%" cy="30%" r="65%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <Stop offset="25%" stopColor={palette.light} />
              <Stop offset="70%" stopColor={palette.primary} />
              <Stop offset="100%" stopColor={palette.dark} />
            </RadialGradient>

            {/* Base gradient */}
            <SvgLinearGradient id={baseGradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={palette.light} />
              <Stop offset="50%" stopColor={palette.primary} />
              <Stop offset="100%" stopColor={palette.dark} />
            </SvgLinearGradient>
          </Defs>

          {/* Bottom Drop Shadow */}
          <Ellipse cx={50} cy={118} rx={36} ry={6} fill="rgba(0, 0, 0, 0.35)" />

          {/* Pawn Base Rim / Skirt */}
          <Ellipse cx={50} cy={112} rx={34} ry={9} fill={palette.dark} />
          <Ellipse cx={50} cy={109} rx={34} ry={8} fill={`url(#${baseGradId})`} />

          {/* Waist / Conical Body */}
          <Path
            d="M 32 108 C 34 82, 38 66, 43 54 L 57 54 C 62 66, 66 82, 68 108 Z"
            fill={`url(#${gradId})`}
          />

          {/* Specular curved body reflection highlight */}
          <Path
            d="M 37 106 C 39 84, 42 70, 46 56 C 44 70, 41 85, 39 106 Z"
            fill="#FFFFFF"
            opacity={0.35}
          />

          {/* Neck Collar Ring */}
          <Ellipse cx={50} cy={52} rx={16} ry={4.5} fill={palette.dark} />
          <Ellipse cx={50} cy={50} rx={15} ry={4} fill={palette.light} />

          {/* Spherical Head with Specular 3D Lighting */}
          <Circle cx={50} cy={30} r={23} fill={`url(#${headGradId})`} />

          {/* Extra Specular Shine Spot on Head */}
          <Ellipse cx={42} cy={22} rx={6} ry={4} fill="#FFFFFF" opacity={0.65} />
        </Svg>
      </Animated.View>

      {/* Multiple Pawns Badge Counter */}
      {count > 1 && (
        <View
          style={[
            styles.countBadge,
            { backgroundColor: '#FFFFFF', borderColor: palette.primary },
          ]}
        >
          <Text style={[styles.countBadgeText, { color: palette.dark }]}>
            {count}
          </Text>
        </View>
      )}

      {/* Blockade Shield Badge */}
      {isBlockade && (
        <View style={styles.blockadeBadge}>
          <Text style={styles.blockadeSymbol}>🛡</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tokenContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionHalo: {
    position: 'absolute',
    borderWidth: 2,
    zIndex: 1,
  },
  beaconWrap: {
    position: 'absolute',
    top: -16,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 40,
  },
  beaconPill: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
    elevation: 4,
  },
  beaconArrowText: {
    color: '#1E293B',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    zIndex: 35,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  blockadeBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#FFD700',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 35,
  },
  blockadeSymbol: {
    fontSize: 8,
  },
});
