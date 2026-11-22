import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LegalAction, Match, Player } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { feedback } from '../feedback/feedback';
import { PLAYER_PALETTES } from '../theme/tokens';
import { InteractiveDice } from './InteractiveDice';
import { PlayerAvatar } from './PlayerAvatar';
import { PrisonCamp } from './PrisonCamp';

interface PlayerSeatProps {
  player: Player;
  isActive: boolean;
  match: Match;
  isRolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
  remainingSeconds: number | null;
  t: Translations;
  legalActions: LegalAction[];
  onSelectAction: (action: LegalAction) => void;
  animatingPawnId?: string;
  showEmoji?: boolean;
  align?: 'left' | 'right';
}

export const PlayerSeat: React.FC<PlayerSeatProps> = ({
  player,
  isActive,
  match,
  isRolling,
  canRoll,
  onRoll,
  remainingSeconds,
  t,
  legalActions,
  onSelectAction,
  animatingPawnId,
  showEmoji = false,
  align = 'left',
}) => {
  const palette = PLAYER_PALETTES[player.color];
  const finishedCount = player.pawns.filter((p) => p.state === 'FINISHED').length;
  const isHuman = player.type === 'HUMAN';
  const isRightAlign = align === 'right';

  const pulseAnim = useRef(new Animated.Value(0)).current;

  // Turn beacon pulse when active
  useEffect(() => {
    if (!isActive) {
      pulseAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, pulseAnim]);

  const auraScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });
  const auraOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.75, 0.2],
  });

  return (
    <View
      style={[
        styles.seatContainer,
        isRightAlign && styles.seatContainerRight,
      ]}
    >
      {/* Active Turn Glowing Aura Ring */}
      {isActive && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.turnAura,
            {
              borderColor: palette.primary,
              backgroundColor: palette.glow,
              transform: [{ scale: auraScale }],
              opacity: auraOpacity,
            },
          ]}
        />
      )}

      {/* Keep the avatar and both roll controls aligned. */}
      <View
        style={[
          styles.mainRow,
          isRightAlign && styles.mainRowRight,
        ]}
      >
        {/* Avatar with Turn Glow Ring */}
        <View style={styles.avatarWrap}>
          <PlayerAvatar
            color={player.color}
            size={40}
            isAI={!isHuman}
            avatarType={player.color === 'RED' || player.color === 'YELLOW' ? 'gentleman' : 'captain'}
          />

          {/* AI Badge */}
          {!isHuman && (
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>AI</Text>
            </View>
          )}

          {/* Countdown timer badge */}
          {isActive && remainingSeconds !== null && (
            <View
              style={[
                styles.timerPill,
                remainingSeconds <= 8 && styles.timerPillUrgent,
              ]}
            >
              <Text style={styles.timerText}>{remainingSeconds}s</Text>
            </View>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={!canRoll || isRolling}
          onPress={onRoll}
          style={({ pressed }) => [
            styles.goBadge,
            !canRoll && !isRolling
              ? styles.goBadgeInactive
              : isHuman
              ? styles.goBadgeHumanActive
              : styles.goBadgeAiActive,
            pressed && canRoll && styles.goBadgePressed,
          ]}
        >
          <Text
            style={[
              styles.goText,
              !canRoll && !isRolling && styles.goTextInactive,
            ]}
          >
            {isRolling ? '...' : 'Go'}
          </Text>
        </Pressable>

        <View
          style={[
            styles.dicePlaceSocket,
            isActive && styles.dicePlaceSocketActive,
            isActive && { borderColor: palette.primary },
          ]}
        >
          {isActive ? (
            <InteractiveDice
              color={player.color}
              diceValue={match.diceValue}
              isRolling={isRolling}
              canRoll={canRoll}
              onRoll={onRoll}
              accessibilityLabel={t.rollDice}
              size={44}
            />
          ) : (
            <View style={styles.emptyDiceSpot}>
              <View style={styles.emptyDiceOutline} />
            </View>
          )}
        </View>
      </View>

      <View style={[styles.metaRow, isRightAlign && styles.mainRowRight]}>
        {/* Reaction Emoji Button (Smiley) */}
        {showEmoji && (
          <Pressable
            onPress={() => {
              feedback.playSfx('ui_wood_tap');
              feedback.triggerHaptic('selection');
            }}
            style={styles.emojiBtn}
          >
            <Text style={styles.emojiText}>😊</Text>
          </Pressable>
        )}

        {/* Player Name and Score Tag */}
        <View style={[styles.playerMeta, isRightAlign && styles.playerMetaRight]}>
          <View style={styles.nameRow}>
            <View style={[styles.colorDot, { backgroundColor: palette.primary }]} />
            <Text style={styles.nameText} numberOfLines={1}>
              {player.name}
            </Text>
          </View>
          <Text style={[styles.scoreText, { color: palette.light }]}>
            {finishedCount}/4 {palette.symbol}
          </Text>
        </View>
      </View>

      <PrisonCamp
        campOwner={player}
        match={match}
        legalActions={legalActions}
        onSelectAction={onSelectAction}
        animatingPawnId={animatingPawnId}
        t={t}
        compact
      />
    </View>
  );
};

const styles = StyleSheet.create({
  seatContainer: {
    paddingHorizontal: 3,
    paddingVertical: 4,
    gap: 4,
    position: 'relative',
    borderRadius: 16,
  },
  seatContainerRight: {
    alignItems: 'flex-end',
  },
  turnAura: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 18,
    borderWidth: 2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mainRowRight: {
    flexDirection: 'row-reverse',
  },
  avatarWrap: {
    position: 'relative',
  },
  aiBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#3B82F6',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  aiBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  timerPill: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  timerPillUrgent: {
    backgroundColor: '#E53935',
    borderColor: '#FFA4A2',
  },
  timerText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  goBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
  goBadgeHumanActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#F8FAFC',
    borderRightColor: '#CBD5E1',
    borderBottomWidth: 3.5,
    borderBottomColor: '#94A3B8',
  },
  goBadgeAiActive: {
    backgroundColor: '#E53935',
    borderWidth: 1.5,
    borderTopColor: '#FF6B6B',
    borderLeftColor: '#EF4444',
    borderRightColor: '#DC2626',
    borderBottomWidth: 3.5,
    borderBottomColor: '#991B1B',
  },
  goBadgeInactive: {
    backgroundColor: '#162854',
    borderWidth: 1.5,
    borderColor: '#233C78',
  },
  goBadgePressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 1.5,
  },
  goText: {
    color: '#1E293B',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  goTextInactive: {
    color: '#94A3B8',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dicePlaceSocket: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(14, 28, 70, 0.65)',
    borderWidth: 1.5,
    borderColor: '#23448A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dicePlaceSocketActive: {
    borderWidth: 2,
    backgroundColor: 'rgba(30, 64, 150, 0.45)',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  emptyDiceSpot: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyDiceOutline: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  emojiBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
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
    fontSize: 18,
  },
  playerMeta: {
    justifyContent: 'center',
  },
  playerMetaRight: {
    alignItems: 'flex-end',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  nameText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
    maxWidth: 88,
  },
  scoreText: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
  },
});
