import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { BOARD_THEMES, BoardStyle } from '../theme/appearance';
import { TABLETOP_BACKDROPS } from '../theme/tabletopAssets';

interface TabletopBackdropProps {
  children: React.ReactNode;
  board?: BoardStyle;
  style?: ViewStyle;
}

export const TabletopBackdrop: React.FC<TabletopBackdropProps> = ({
  children,
  board = 'classic',
  style,
}) => {
  const painting = TABLETOP_BACKDROPS[board];

  return (
    <LinearGradient
      colors={BOARD_THEMES[board].backdrop}
      locations={[0, 0.45, 1]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={[styles.backdrop, style]}
    >
      {board === 'classic' ? (
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
            <Defs>
              <RadialGradient id="cloudGlow1" cx="20%" cy="25%" r="40%">
                <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
                <Stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id="cloudGlow2" cx="80%" cy="75%" r="45%">
                <Stop offset="0%" stopColor="#60A5FA" stopOpacity="0.18" />
                <Stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
              </RadialGradient>
            </Defs>

            {/* Soft cosmic nebula clouds */}
            <Circle cx={80} cy={200} r={180} fill="url(#cloudGlow1)" />
            <Circle cx={320} cy={600} r={200} fill="url(#cloudGlow2)" />

            {/* Twinkling 4-point Diamond Stars */}
            <G fill="#FFFFFF">
              {/* Upper sky stars */}
              <Path d="M45,70 Q45,80 35,80 Q45,80 45,90 Q45,80 55,80 Q45,80 45,70 Z" opacity={0.85} />
              <Path d="M350,110 Q350,118 342,118 Q350,118 350,126 Q350,118 358,118 Q350,118 350,110 Z" opacity={0.75} />
              <Path d="M120,160 Q120,166 114,166 Q120,166 120,172 Q120,166 126,166 Q120,166 120,160 Z" opacity={0.65} />
              <Path d="M280,240 Q280,249 271,249 Q280,249 280,258 Q280,249 289,249 Q280,249 280,240 Z" opacity={0.9} />

              {/* Mid sky stars */}
              <Path d="M30,340 Q30,347 23,347 Q30,347 30,354 Q30,347 37,347 Q30,347 30,340 Z" opacity={0.7} />
              <Path d="M375,410 Q375,419 366,419 Q375,419 375,428 Q375,419 384,419 Q375,419 375,410 Z" opacity={0.85} />
              <Path d="M85,490 Q85,496 79,496 Q85,496 85,502 Q85,496 91,496 Q85,496 85,490 Z" opacity={0.6} />

              {/* Lower sky stars */}
              <Path d="M330,570 Q330,577 323,577 Q330,577 330,584 Q330,577 337,577 Q330,577 330,570 Z" opacity={0.75} />
              <Path d="M50,680 Q50,690 40,690 Q50,690 50,700 Q50,690 60,690 Q50,690 50,680 Z" opacity={0.9} />
              <Path d="M260,720 Q260,726 254,726 Q260,726 260,732 Q260,726 266,726 Q260,726 260,720 Z" opacity={0.65} />
              <Path d="M360,760 Q360,768 352,768 Q360,768 360,776 Q360,768 368,768 Q360,768 360,760 Z" opacity={0.8} />

              {/* Tiny circular pin-point stars */}
              <Circle cx={85} cy={95} r={1.5} opacity={0.7} />
              <Circle cx={210} cy={130} r={1.8} opacity={0.8} />
              <Circle cx={310} cy={75} r={1.2} opacity={0.6} />
              <Circle cx={165} cy={220} r={1.6} opacity={0.75} />
              <Circle cx={60} cy={275} r={1.4} opacity={0.5} />
              <Circle cx={345} cy={315} r={1.8} opacity={0.7} />
              <Circle cx={220} cy={380} r={1.2} opacity={0.5} />
              <Circle cx={140} cy={440} r={1.5} opacity={0.65} />
              <Circle cx={295} cy={490} r={2} opacity={0.85} />
              <Circle cx={40} cy={550} r={1.3} opacity={0.6} />
              <Circle cx={190} cy={610} r={1.7} opacity={0.75} />
              <Circle cx={110} cy={710} r={1.4} opacity={0.65} />
              <Circle cx={315} cy={660} r={1.6} opacity={0.7} />
              <Circle cx={205} cy={750} r={1.3} opacity={0.55} />
            </G>
          </Svg>
        </View>

      ) : painting ? (
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <Image source={painting} style={styles.painting} resizeMode="stretch" fadeDuration={0} />
        </View>
      ) : null}

      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  painting: { width: '100%', height: '100%' },
  backdrop: {
    flex: 1,
    overflow: 'hidden',
  },
});
