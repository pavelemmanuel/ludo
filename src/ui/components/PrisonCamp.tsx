import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LegalAction, Match, Pawn, Player } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';
import { PawnToken } from './PawnToken';

interface PrisonCampProps {
  campOwner: Player;
  match: Match;
  legalActions: LegalAction[];
  onSelectAction: (action: LegalAction) => void;
  t: Translations;
  compact?: boolean;
  animatingPawnId?: string;
}

export const PrisonCamp: React.FC<PrisonCampProps> = ({
  campOwner,
  match,
  legalActions,
  onSelectAction,
  t,
  compact = false,
  animatingPawnId,
}) => {
  if (match.rules.rulesetId !== 'CUSTOM_PRISON') {
    return null;
  }

  const prisoners: Pawn[] = [];
  for (const pl of match.players) {
    for (const pawn of pl.pawns) {
      if (
        pawn.state === 'PRISONER' &&
        pawn.prisonCampOwnerId === campOwner.id
      ) {
        prisoners.push(pawn);
      }
    }
  }

  const campPalette = PLAYER_PALETTES[campOwner.color];
  const slotSize = compact ? 24 : 28;
  const slotsPerRow = 4;
  const rows = Math.max(1, Math.ceil(prisoners.length / slotsPerRow));

  return (
    <View style={[styles.alcove, compact && styles.alcoveCompact]}>
      {/* Brass corner rivets */}
      <View style={[styles.rivet, styles.rivetTL]} />
      <View style={[styles.rivet, styles.rivetTR]} />
      <View style={[styles.rivet, styles.rivetBL]} />
      <View style={[styles.rivet, styles.rivetBR]} />

      <View style={styles.headerRow}>
        <View style={styles.ownerRow}>
          <View
            style={[styles.ownerDot, { backgroundColor: campPalette.primary }]}
          />
          <Text style={styles.title} numberOfLines={1}>
            {t.prisonCampLabel}
          </Text>
        </View>
        {prisoners.length > 0 && (
          <Text style={styles.countBadge}>{prisoners.length}</Text>
        )}
      </View>

      <View style={styles.sockets}>
        {Array.from({ length: rows }, (_, row) => (
          <View key={row} style={styles.socketsRow}>
            {Array.from({ length: slotsPerRow }, (_, column) => {
              const prisoner = prisoners[row * slotsPerRow + column];
              const visiblePawn = prisoner && prisoner.id !== animatingPawnId
                ? prisoner
                : null;
              const releaseAction = visiblePawn
                ? legalActions.find(
                    (action) =>
                      action.type === 'RELEASE_PRISONER' && action.pawnId === visiblePawn.id
                  )
                : undefined;

              return (
                <View
                  key={column}
                  style={[
                    styles.socket,
                    {
                      width: slotSize,
                      height: slotSize,
                      borderRadius: slotSize / 2,
                      borderColor: releaseAction
                        ? THEME.brassHighlight
                        : campPalette.primary,
                    },
                  ]}
                >
                  {visiblePawn ? (
                    <View style={styles.pawnCenter}>
                      <PawnToken
                        color={visiblePawn.color}
                        size={slotSize - 4}
                        isSelectable={Boolean(releaseAction)}
                        onPress={releaseAction ? () => onSelectAction(releaseAction) : undefined}
                      />
                    </View>
                  ) : (
                    <View style={styles.emptySocketInner} />
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  alcove: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: THEME.walnutRecess,
    borderWidth: 1,
    borderTopWidth: 2,
    borderTopColor: THEME.walnutGroove,
    borderColor: THEME.walnutHighlight,
    position: 'relative',
  },
  alcoveCompact: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  rivet: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: THEME.brass,
    opacity: 0.75,
  },
  rivetTL: { top: 4, left: 4 },
  rivetTR: { top: 4, right: 4 },
  rivetBL: { bottom: 4, left: 4 },
  rivetBR: { bottom: 4, right: 4 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ownerDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  title: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.textMutedOnDark,
    letterSpacing: 0.3,
  },
  countBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: THEME.brassHighlight,
    fontVariant: ['tabular-nums'],
  },
  sockets: {
    gap: 4,
  },
  socketsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 4,
  },
  socket: {
    backgroundColor: THEME.feltWell,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySocketInner: {
    width: '55%',
    height: '55%',
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(217, 164, 65, 0.16)',
  },
  pawnCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -2,
  },
});
