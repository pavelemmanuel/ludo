import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient as SvgGrad,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

interface LudoWoodSignProps {
  width?: number;
}

export const LudoWoodSign: React.FC<LudoWoodSignProps> = ({ width = 320 }) => {
  const height = Math.round(width * 0.58);

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height} viewBox="0 0 340 200">
        <Defs>
          {/* Wood Plank Gradient */}
          <SvgGrad id="woodPlank" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#A0693B" />
            <Stop offset="30%" stopColor="#85532B" />
            <Stop offset="70%" stopColor="#6E401F" />
            <Stop offset="100%" stopColor="#542F15" />
          </SvgGrad>

          {/* Wood Edge Shadow */}
          <SvgGrad id="woodEdge" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor="#43220C" />
            <Stop offset="100%" stopColor="#2E1606" />
          </SvgGrad>

          {/* 3D Dice White Face */}
          <SvgGrad id="dieWhiteFace" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="85%" stopColor="#F1F5F9" />
            <Stop offset="100%" stopColor="#CBD5E1" />
          </SvgGrad>

          {/* 3D Letter Golden Face */}
          <SvgGrad id="letterGold" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFE082" />
            <Stop offset="40%" stopColor="#FFB300" />
            <Stop offset="100%" stopColor="#FF8F00" />
          </SvgGrad>

          {/* 3D Letter Extrusion Shadow */}
          <SvgGrad id="letterExtrude" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#E65100" />
            <Stop offset="100%" stopColor="#BF360C" />
          </SvgGrad>

          {/* Brass Rivet */}
          <SvgGrad id="rivetGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#FFF9C4" />
            <Stop offset="50%" stopColor="#FFD54F" />
            <Stop offset="100%" stopColor="#FF8F00" />
          </SvgGrad>
        </Defs>

        {/* --- 2 White 3D Dice resting on top of the wooden plank --- */}
        {/* Die 1 (Left, tilted slightly left) */}
        <G transform="translate(108, 12) rotate(-8)">
          {/* Die shadow */}
          <Ellipse cx={25} cy={48} rx={22} ry={6} fill="rgba(0,0,0,0.3)" />
          {/* Die bottom extrusion */}
          <Rect x={4} y={10} width={42} height={40} rx={9} fill="#94A3B8" />
          {/* Die front face */}
          <Rect x={4} y={6} width={42} height={38} rx={9} fill="url(#dieWhiteFace)" stroke="#CBD5E1" strokeWidth={1} />
          {/* Pips for face (5 dots) */}
          <Circle cx={14} cy={16} r={3} fill="#1E293B" />
          <Circle cx={36} cy={16} r={3} fill="#1E293B" />
          <Circle cx={25} cy={25} r={3.2} fill="#E53935" />
          <Circle cx={14} cy={34} r={3} fill="#1E293B" />
          <Circle cx={36} cy={34} r={3} fill="#1E293B" />
        </G>

        {/* Die 2 (Right, tilted slightly right) */}
        <G transform="translate(168, 8) rotate(12)">
          {/* Die shadow */}
          <Ellipse cx={26} cy={48} rx={22} ry={6} fill="rgba(0,0,0,0.3)" />
          {/* Die bottom extrusion */}
          <Rect x={4} y={10} width={42} height={40} rx={9} fill="#94A3B8" />
          {/* Die front face */}
          <Rect x={4} y={6} width={42} height={38} rx={9} fill="url(#dieWhiteFace)" stroke="#CBD5E1" strokeWidth={1} />
          {/* Pips for face (3 dots) */}
          <Circle cx={14} cy={15} r={3} fill="#1E293B" />
          <Circle cx={25} cy={25} r={3} fill="#1E293B" />
          <Circle cx={36} cy={35} r={3} fill="#1E293B" />
        </G>

        {/* --- Rustic Wooden Plank Board --- */}
        {/* Sign Drop Shadow */}
        <Rect x={18} y={56} width={304} height={126} rx={16} fill="rgba(0,0,0,0.4)" />

        {/* Outer Dark Wooden Border & Bevel */}
        <Rect x={16} y={50} width={308} height={124} rx={16} fill="#3E1E09" />
        <Rect x={20} y={54} width={300} height={116} rx={12} fill="url(#woodPlank)" stroke="#532B0F" strokeWidth={2} />

        {/* Horizontal Plank Slat Grooves */}
        <Path d="M 20 92 L 320 92" stroke="#3A1C08" strokeWidth={2.5} opacity={0.7} />
        <Path d="M 20 93 L 320 93" stroke="#B87B4B" strokeWidth={1} opacity={0.4} />

        <Path d="M 20 132 L 320 132" stroke="#3A1C08" strokeWidth={2.5} opacity={0.7} />
        <Path d="M 20 133 L 320 133" stroke="#B87B4B" strokeWidth={1} opacity={0.4} />

        {/* Subtle Woodgrain Streaks */}
        <Path d="M 35 72 Q 90 70 140 73" stroke="#5A3114" strokeWidth={1.5} opacity={0.5} fill="none" />
        <Path d="M 210 74 Q 260 72 305 75" stroke="#5A3114" strokeWidth={1.5} opacity={0.5} fill="none" />
        <Path d="M 40 112 Q 110 114 170 110" stroke="#5A3114" strokeWidth={1.5} opacity={0.5} fill="none" />
        <Path d="M 195 152 Q 250 150 295 153" stroke="#5A3114" strokeWidth={1.5} opacity={0.5} fill="none" />

        {/* Corner Golden Rivets / Studs */}
        <Circle cx={32} cy={64} r={4.5} fill="url(#rivetGrad)" stroke="#532B0F" strokeWidth={1} />
        <Circle cx={308} cy={64} r={4.5} fill="url(#rivetGrad)" stroke="#532B0F" strokeWidth={1} />
        <Circle cx={32} cy={158} r={4.5} fill="url(#rivetGrad)" stroke="#532B0F" strokeWidth={1} />
        <Circle cx={308} cy={158} r={4.5} fill="url(#rivetGrad)" stroke="#532B0F" strokeWidth={1} />

        {/* --- Chunky 3D Cartoon Bubble Letters: "LUDO" --- */}
        {/* Layer 1: Deep drop shadow */}
        <SvgText
          x={170}
          y={136}
          fontSize={68}
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          textAnchor="middle"
          fill="#1A0A02"
          opacity={0.8}
        >
          LUDO
        </SvgText>

        {/* Layer 2: 3D Extrusion Bevel (Dark Orange / Red-Brown) */}
        <SvgText
          x={170}
          y={130}
          fontSize={68}
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          textAnchor="middle"
          fill="url(#letterExtrude)"
          stroke="#7E1C00"
          strokeWidth={6}
          strokeLinejoin="round"
        >
          LUDO
        </SvgText>

        {/* Layer 3: Main Golden-Amber Bubble Letter Face */}
        <SvgText
          x={170}
          y={122}
          fontSize={68}
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          textAnchor="middle"
          fill="url(#letterGold)"
          stroke="#FFF9C4"
          strokeWidth={1.5}
        >
          LUDO
        </SvgText>

        {/* Layer 4: Top Rim White Shine Highlights */}
        <Path
          d="M 68 84 Q 78 80 88 84"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.75}
        />
        <Path
          d="M 124 84 Q 140 80 156 84"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.75}
        />
        <Path
          d="M 188 84 Q 206 80 224 84"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.75}
        />
        <Path
          d="M 252 84 Q 268 80 284 84"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.75}
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
