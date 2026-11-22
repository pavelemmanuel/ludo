import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgGrad,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { PlayerColor } from '../../engine/types';
import { PLAYER_PALETTES } from '../theme/tokens';

interface PlayerAvatarProps {
  color: PlayerColor;
  size?: number;
  isAI?: boolean;
  avatarType?: 'gentleman' | 'captain' | 'lady' | 'casual';
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  color,
  size = 50,
  avatarType = 'gentleman',
}) => {
  const palette = PLAYER_PALETTES[color];

  return (
    <View
      style={[
        styles.avatarWrapper,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          borderColor: palette.primary,
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 60 60">
        <Defs>
          {/* Background gradient for the portrait */}
          <SvgGrad id={`avatarBg_${color}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#4A148C" />
            <Stop offset="50%" stopColor="#2A0845" />
            <Stop offset="100%" stopColor="#0D1B48" />
          </SvgGrad>

          <SvgGrad id="suitGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#E91E63" />
            <Stop offset="100%" stopColor="#880E4F" />
          </SvgGrad>

          <SvgGrad id="goldChain" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#FFE082" />
            <Stop offset="100%" stopColor="#FFB300" />
          </SvgGrad>
        </Defs>

        {/* Squircle card background */}
        <Rect
          x={0}
          y={0}
          width={60}
          height={60}
          rx={16}
          fill={`url(#avatarBg_${color})`}
        />

        {/* Character Portrait (Illustrated Cartoon Gentleman with Hat/Mustache/Suit) */}
        {avatarType === 'gentleman' ? (
          <>
            {/* Shoulders & Fancy Pink/Magenta Suit */}
            <Path
              d="M 6 60 Q 30 40 54 60 Z"
              fill="url(#suitGrad)"
            />
            {/* White Shirt Collar */}
            <Path
              d="M 23 48 L 30 57 L 37 48 Z"
              fill="#FFFFFF"
            />
            {/* Golden Bow Tie */}
            <Path
              d="M 26 48 L 34 52 L 34 48 L 26 52 Z"
              fill="url(#goldChain)"
            />
            <Circle cx={30} cy={50} r={2} fill="#FF8F00" />

            {/* Neck */}
            <Rect x={26} y={38} width={8} height={12} rx={2} fill="#FFCC80" />

            {/* Head / Face */}
            <Ellipse cx={30} cy={30} rx={13} ry={14} fill="#FFD54F" />
            <Ellipse cx={30} cy={30} rx={12} ry={13} fill="#FFE0B2" />

            {/* Hair Sides */}
            <Path
              d="M 17 26 Q 16 34 20 38 Q 18 30 20 25 Z"
              fill="#3E2723"
            />
            <Path
              d="M 43 26 Q 44 34 40 38 Q 42 30 40 25 Z"
              fill="#3E2723"
            />

            {/* Eyes & Eyebrows */}
            <Circle cx={25} cy={27} r={1.6} fill="#212121" />
            <Circle cx={35} cy={27} r={1.6} fill="#212121" />
            <Path d="M 22 24 Q 25 22 28 24" stroke="#3E2723" strokeWidth={1.2} fill="none" />
            <Path d="M 32 24 Q 35 22 38 24" stroke="#3E2723" strokeWidth={1.2} fill="none" />

            {/* Elegant Mustache */}
            <Path
              d="M 23 35 Q 27 34 30 36 Q 33 34 37 35 Q 39 37 36 37 Q 30 37 24 37 Q 21 37 23 35 Z"
              fill="#3E2723"
            />

            {/* Fedora / Top Hat */}
            <Ellipse cx={30} cy={18} rx={18} ry={4} fill="#212121" />
            <Path
              d="M 18 18 Q 19 8 30 7 Q 41 8 42 18 Z"
              fill="#263238"
            />
            {/* Hat Ribbon */}
            <Path
              d="M 18 17 Q 30 15 42 17"
              stroke="#E91E63"
              strokeWidth={2.5}
              fill="none"
            />
          </>
        ) : (
          <>
            {/* Captain / Gamer Avatar */}
            <Path
              d="M 8 60 Q 30 42 52 60 Z"
              fill="#1976D2"
            />
            <Path
              d="M 24 48 L 30 55 L 36 48 Z"
              fill="#FFFFFF"
            />
            <Rect x={26} y={38} width={8} height={10} rx={2} fill="#FFCC80" />
            <Circle cx={30} cy={29} r={13} fill="#FFE0B2" />
            {/* Smile & Cool Glasses */}
            <Rect x={20} y={23} width={9} height={7} rx={2} fill="#212121" />
            <Rect x={31} y={23} width={9} height={7} rx={2} fill="#212121" />
            <Path d="M 29 26 L 31 26" stroke="#424242" strokeWidth={1.5} />
            <Path d="M 26 35 Q 30 38 34 35" stroke="#D84315" strokeWidth={1.5} fill="none" />
            {/* Cap */}
            <Path
              d="M 16 22 Q 30 11 44 22 Z"
              fill={palette.primary}
            />
            <Ellipse cx={30} cy={22} rx={16} ry={3.5} fill={palette.dark} />
          </>
        )}

        {/* Shiny border stroke around avatar card */}
        <Rect
          x={1}
          y={1}
          width={58}
          height={58}
          rx={15}
          fill="none"
          stroke={palette.primary}
          strokeWidth={2}
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  avatarWrapper: {
    borderWidth: 2,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
});
