import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGrad,
  Path,
  Polygon,
  Stop,
} from 'react-native-svg';
import { THEME } from '../theme/tokens';

interface LudoHeaderProps {
  playerName?: string;
  coins?: number | string;
  onBack?: () => void;
  onSettings?: () => void;
  showBack?: boolean;
  showSettings?: boolean;
  settingsLabel?: string;
}

export const LudoHeader: React.FC<LudoHeaderProps> = ({
  playerName = 'Player 340',
  coins,
  onBack,
  onSettings,
  showBack = true,
  showSettings = true,
  settingsLabel = 'Settings',
}) => {
  return (
    <View style={styles.headerWrapper}>
      {/* Curved Blue Scallop SVG Background */}
      <View style={styles.svgBackground} pointerEvents="none">
        <Svg width="100%" height={88} viewBox="0 0 390 88" preserveAspectRatio="none">
          <Defs>
            <SvgGrad id="headerGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#2A7EE9" />
              <Stop offset="70%" stopColor="#1E67D4" />
              <Stop offset="100%" stopColor="#1957B7" />
            </SvgGrad>
          </Defs>
          <Path
            d="M0,0 L390,0 L390,72 Q330,72 290,82 Q245,92 195,92 Q145,92 100,82 Q60,72 0,72 Z"
            fill="url(#headerGrad)"
          />
        </Svg>
      </View>

      <View style={styles.controlsRow}>
        {/* Left Squircle Exit / Back Button */}
        {showBack ? (
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            hitSlop={8}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              {/* Exit arrow icon */}
              <Path
                d="M11 17L6 12M6 12L11 7M6 12L18 12M6 6V18"
                stroke="#FFFFFF"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        ) : (
          <View style={styles.btnPlaceholder} />
        )}

        {/* Center Badges: Player Name & Coins */}
        <View style={styles.centerBadges}>
          {/* Player Name Pill */}
          <View style={styles.pillBadge}>
            <Text style={styles.playerNameText} numberOfLines={1}>
              {playerName}
            </Text>
          </View>

          {coins != null && (
            <View style={[styles.pillBadge, styles.coinPill]}>
              {/* Gold Coin Icon */}
              <View style={styles.coinIconWrap}>
                <Svg width={18} height={18} viewBox="0 0 24 24">
                  <Defs>
                    <SvgGrad id="coinGrad" x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0%" stopColor="#FFE082" />
                      <Stop offset="50%" stopColor="#FFB300" />
                      <Stop offset="100%" stopColor="#FF8F00" />
                    </SvgGrad>
                  </Defs>
                  <Circle cx={12} cy={12} r={11} fill="url(#coinGrad)" stroke="#FFA000" strokeWidth={1.5} />
                  <Circle cx={12} cy={12} r={7.5} fill="none" stroke="#FFF8E1" strokeWidth={1} opacity={0.6} />
                  <Polygon
                    points="12,6.5 13.6,10 17.5,10.4 14.6,13 15.4,16.8 12,14.8 8.6,16.8 9.4,13 6.5,10.4 10.4,10"
                    fill="#FFFDE7"
                  />
                </Svg>
              </View>
              <Text style={styles.coinCountText}>{coins}</Text>
            </View>
          )}
        </View>

        {/* Right Squircle Settings Gear Button */}
        {showSettings ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={settingsLabel}
            onPress={onSettings}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            hitSlop={8}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              {/* Modern Gear Icon */}
              <Path
                d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
                fill="#FFFFFF"
              />
              <Path
                d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"
                stroke="#FFFFFF"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        ) : (
          <View style={styles.btnPlaceholder} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerWrapper: {
    position: 'relative',
    width: '100%',
    paddingTop: Platform.OS === 'android' ? 6 : 2,
    paddingBottom: 14,
    zIndex: 50,
  },
  svgBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#1E5BB5',
    borderWidth: 1.5,
    borderTopColor: '#4A92F7',
    borderLeftColor: '#3B82F6',
    borderRightColor: '#164791',
    borderBottomWidth: 3.5,
    borderBottomColor: '#103774',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
  iconBtnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 1.5,
  },
  btnPlaceholder: {
    width: 44,
    height: 44,
  },
  centerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pillBadge: {
    backgroundColor: THEME.pillBg,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: THEME.pillBorder,
    paddingVertical: 5,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  coinPill: {
    flexDirection: 'row',
    gap: 6,
    paddingLeft: 7,
    paddingRight: 14,
  },
  coinIconWrap: {
    marginRight: 2,
  },
  playerNameText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  coinCountText: {
    color: '#FFE082',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
