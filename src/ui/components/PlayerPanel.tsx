import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LegalAction, Match, Player } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';
import { PlayerAvatar } from './PlayerAvatar';
import { PrisonCamp } from './PrisonCamp';

interface PlayerPanelProps {
  player: Player;
  isActive: boolean;
  match: Match;
  legalActions: LegalAction[];
  onSelectAction: (action: LegalAction) => void;
  remainingSeconds: number | null;
  t: Translations;
  compact?: boolean;
}

export const PlayerPanel: React.FC<PlayerPanelProps> = ({
  player,
  isActive,
  match,
  legalActions,
  onSelectAction,
  remainingSeconds,
  t,
  compact = false,
}) => {
  const palette = PLAYER_PALETTES[player.color];
  const finishedCount = player.pawns.filter((p) => p.state === 'FINISHED').length;
  const rankIndex = match.rankings.indexOf(player.id);

  return (
    <View
      style={[
        styles.panelCard,
        compact && styles.panelCardCompact,
        {
          borderColor: isActive ? palette.primary : '#28468E',
          borderTopColor: isActive ? palette.light : '#3B82F6',
          borderBottomColor: '#0E1D4A',
          backgroundColor: isActive ? '#1A3378' : '#14275E',
          opacity: player.forfeited ? 0.55 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        {/* Avatar with Illustrated Character Portrait */}
        <PlayerAvatar
          color={player.color}
          size={compact ? 42 : 50}
          isAI={player.type !== 'HUMAN'}
          avatarType={player.color === 'RED' || player.color === 'YELLOW' ? 'gentleman' : 'captain'}
        />

        {/* Info Column */}
        <View style={styles.infoCol}>
          <View style={styles.nameRow}>
            <Text style={styles.playerName} numberOfLines={1}>
              {player.name}
            </Text>
            {player.type !== 'HUMAN' && (
              <View style={styles.aiTag}>
                <Text style={styles.aiTagText}>AI</Text>
              </View>
            )}
          </View>

          {/* Score or Forfeit indicator */}
          <View style={styles.scoreRow}>
            <Text style={[styles.scoreText, { color: palette.light }]}>
              {finishedCount}/4 {t.actionMovePawn.split(' ')[0]}
            </Text>
          </View>
        </View>

        {/* Right Status: "Go" Badge when active or Timer */}
        <View style={styles.statusGroup}>
          {isActive ? (
            <View
              style={[
                styles.goTurnBadge,
                { backgroundColor: player.type === 'HUMAN' ? '#FFFFFF' : '#E53935' },
              ]}
            >
              <Text
                style={[
                  styles.goTurnText,
                  { color: player.type === 'HUMAN' ? '#1E293B' : '#FFFFFF' },
                ]}
              >
                Go
              </Text>
            </View>
          ) : rankIndex !== -1 ? (
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>#{rankIndex + 1}</Text>
            </View>
          ) : player.forfeited ? (
            <Text style={styles.forfeitText}>{t.forfeitedLabel}</Text>
          ) : null}

          {/* Countdown timer badge if active */}
          {isActive && remainingSeconds !== null && (
            <View
              style={[
                styles.timerBadge,
                remainingSeconds <= 8 && { backgroundColor: THEME.danger },
              ]}
            >
              <Text
                style={[
                  styles.timerText,
                  remainingSeconds <= 8 && { color: '#FFFFFF' },
                ]}
              >
                {remainingSeconds}s
              </Text>
            </View>
          )}
        </View>
      </View>

      <PrisonCamp
        campOwner={player}
        match={match}
        legalActions={legalActions}
        onSelectAction={onSelectAction}
        t={t}
        compact={compact}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  panelCard: {
    backgroundColor: '#14275E',
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 8,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 4,
    flex: 1,
  },
  panelCardCompact: {
    padding: 6,
    borderRadius: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    maxWidth: 90,
  },
  aiTag: {
    backgroundColor: '#3B82F6',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  aiTagText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  scoreRow: {
    marginTop: 1,
  },
  scoreText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusGroup: {
    alignItems: 'flex-end',
    gap: 4,
  },
  goTurnBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  goTurnText: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  rankBadge: {
    backgroundColor: '#FFB800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rankText: {
    color: '#1E293B',
    fontSize: 12,
    fontWeight: '900',
  },
  forfeitText: {
    color: '#FF6B6B',
    fontSize: 10,
    fontWeight: '800',
  },
  timerBadge: {
    backgroundColor: '#1E3A8A',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  timerText: {
    color: '#FFE082',
    fontSize: 10,
    fontWeight: '800',
  },
});
