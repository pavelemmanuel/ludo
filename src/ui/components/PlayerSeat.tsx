import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LegalAction, Match, Player } from '../../engine/types';
import { getPlayerColors } from '../../engine/rulesets';
import { Translations } from '../../i18n/translations';
import { CONTROL_THEMES, ControlStyle } from '../theme/appearance';
import type { PawnStyle } from '../theme/appearance';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { PLAYER_CONTROL_ARTWORK } from '../theme/tabletopAssets';
import { PLAYER_PALETTES, THEME } from '../theme/tokens';
import { InteractiveDice } from './InteractiveDice';
import { PawnArtwork } from './PawnToken';
import { PlayerAvatar } from './PlayerAvatar';
import { PrisonCamp, PrisonFlightSlot } from './PrisonCamp';
import { TactileButton } from './TactileButton';

interface PlayerSeatProps {
  player: Player;
  isActive: boolean;
  match: Match;
  isRolling: boolean;
  showSixBonus?: boolean;
  diceValue: number | null;
  previousDiceValue?: number;
  canRoll: boolean;
  compactHeight?: boolean;
  oppositeFacing?: boolean;
  onRoll: () => void;
  onPassTurn?: () => void;
  remainingSeconds: number | null;
  t: Translations;
  legalActions: LegalAction[];
  onSelectAction: (action: LegalAction) => void;
  flightSlot?: PrisonFlightSlot;
}

const AVATAR_PAWNS: Record<Exclude<ControlStyle, 'classic'>, PawnStyle> = {
  harbor: 'sailor',
  crest: 'royal',
  console: 'pin',
  meadow: 'sprout',
  sugar: 'jelly',
};

function EmptyDie({ controls }: { controls: ControlStyle }) {
  const theme = CONTROL_THEMES[controls];
  const color = theme.mutedInk;
  return (
    <Svg accessible={false} width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.3} opacity={0.64}>
      {controls === 'classic' && <Rect x={6} y={6} width={12} height={12} rx={2.4} />}
      {controls === 'harbor' && <Circle cx={12} cy={12} r={6.3} />}
      {controls === 'crest' && <Path d="M12 3.5 20.5 12 12 20.5 3.5 12Z" />}
      {controls === 'console' && <Path d="M5 10V5h5m4 0h5v5m0 4v5h-5m-4 0H5v-5m4-2h6" />}
    </Svg>
  );
}

export function PlayerSeat({
  player, isActive, match, isRolling, showSixBonus, diceValue, previousDiceValue,
  canRoll, compactHeight = false, oppositeFacing = false, onRoll, onPassTurn, remainingSeconds, t, legalActions, onSelectAction, flightSlot,
}: PlayerSeatProps) {
  const { appearance: { controls } } = usePawnPreferences();
  const [seatWidth, setSeatWidth] = useState(0);
  const compact = seatWidth > 0 && seatWidth < 166;
  const theme = CONTROL_THEMES[controls];
  const palette = PLAYER_PALETTES[player.color];
  const colors = getPlayerColors(player.color, match.seatMode);
  const isHuman = player.type === 'HUMAN';
  const rollReady = isActive && canRoll && !isRolling;
  const portraitSize = compact ? 24 : 30;
  const portraitRadius = controls === 'crest' || controls === 'meadow'
    ? portraitSize / 2
    : controls === 'console' ? 4 : theme.radius;

  const pendingDice = isActive ? match.pendingTurn?.dice : undefined;
  const queuedDice = match.status === 'SELECT_PAWN' && !isRolling ? pendingDice?.slice(1) : pendingDice;

  return (
    <View style={[styles.seat, compactHeight && styles.shortSeat, oppositeFacing && styles.oppositeSeat, player.forfeited && styles.forfeited]}>
      <View
        onLayout={(event) => setSeatWidth(Math.floor(event.nativeEvent.layout.width))}
        style={[styles.dock, compact && styles.compactDock, compactHeight && styles.shortDock]}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
          <Image accessible={false} source={PLAYER_CONTROL_ARTWORK[controls]} resizeMode="stretch" fadeDuration={0} style={styles.artwork} />
        </View>

        <View style={styles.avatarWrap}>
          <View style={[
            styles.avatar,
            {
              width: portraitSize,
              height: portraitSize,
              backgroundColor: theme.identity,
              borderColor: palette.light,
              borderRadius: portraitRadius,
            },
          ]}>
            {controls === 'classic' ? (
              <PlayerAvatar
                color={player.color}
                size={portraitSize - 5}
                isAI={!isHuman}
                avatarType={player.color === 'RED' || player.color === 'YELLOW' ? 'gentleman' : 'captain'}
              />
            ) : (
              <PawnArtwork color={player.color} size={portraitSize - 4} style={AVATAR_PAWNS[controls]} />
            )}
          </View>
          {!isHuman && (
            <Text style={[styles.botBadge, { backgroundColor: theme.socket, color: theme.ink }]}>AI</Text>
          )}
        </View>

        <View style={styles.identity}>
          <Text
            accessibilityLabel={`${player.name}, ${colors.map((color) => t.colorNames[color]).join(', ')}`}
            numberOfLines={compact ? 2 : 1}
            style={[styles.name, compact && styles.compactName, { color: theme.ink }]}
          >
            {player.name}
          </Text>
          {colors.length > 1 && (
            <View style={styles.colorPair} aria-hidden>
              {colors.map((color) => (
                <View key={color} style={[styles.colorDot, { backgroundColor: PLAYER_PALETTES[color].primary }]} />
              ))}
            </View>
          )}
          {!!queuedDice?.length && (
            <Text
              accessibilityLabel={`${t.pendingDice} ${queuedDice.join(', ')}`}
              numberOfLines={1}
              style={[styles.pendingDice, { color: theme.ink }]}
            >
              {queuedDice.join(' · ')}
            </Text>
          )}
          {isActive && remainingSeconds !== null && (
            <Text style={[
              styles.timer,
              { color: theme.ink, backgroundColor: remainingSeconds <= 8 ? '#A72832' : theme.socket },
            ]}>
              {remainingSeconds}s
            </Text>
          )}
        </View>

        <View style={[
          styles.diceDock,
          {
            backgroundColor: `${theme.socket}55`,
            borderColor: rollReady ? THEME.brassHighlight : isActive ? palette.light : `${theme.edge}80`,
            borderRadius: controls === 'harbor' ? 22 : theme.diceRadius,
          },
          rollReady && styles.readyDiceDock,
        ]}>
          {isActive ? (
            <InteractiveDice
              color={player.color}
              controlStyle={controls}
              diceValue={diceValue}
              previousDiceValue={previousDiceValue}
              isRolling={isRolling}
              showSixBonus={showSixBonus}
              canRoll={canRoll}
              onRoll={onRoll}
              accessibilityLabel={t.rollDice}
              size={36}
            />
          ) : <EmptyDie controls={controls} />}
          {rollReady && (
            <View pointerEvents="none" aria-hidden style={styles.rollCue}>
              <Text style={styles.rollCueLabel}>{t.rollDice}</Text>
              <View style={styles.rollCueArrow} />
            </View>
          )}
        </View>
      </View>

      {onPassTurn && <TactileButton label={t.passTurn} onPress={onPassTurn} variant="walnut" />}

      <PrisonCamp
        campOwner={player}
        match={match}
        legalActions={legalActions}
        onSelectAction={onSelectAction}
        flightSlot={flightSlot}
        t={t}
        compact
        compactWidth={compactHeight ? seatWidth : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  seat: { flex: 1, minWidth: 0, gap: 4, paddingTop: 22 },
  shortSeat: { paddingTop: 24 },
  oppositeSeat: { transform: [{ rotate: '180deg' }] },
  forfeited: { opacity: 0.56 },
  dock: {
    minHeight: 64,
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 12,
  },
  compactDock: { paddingHorizontal: 7, gap: 4 },
  shortDock: { minHeight: 52, paddingTop: 4, paddingBottom: 4 },
  artwork: { width: '100%', height: '100%' },
  avatarWrap: { position: 'relative' },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  botBadge: {
    position: 'absolute', bottom: -4, alignSelf: 'center',
    borderRadius: 4, paddingHorizontal: 3, fontSize: 8, fontWeight: '900',
  },
  identity: { flex: 1, minWidth: 0, gap: 2, alignItems: 'flex-start' },
  colorPair: { flexDirection: 'row', gap: 4 },
  colorDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: '#FFFFFF' },
  name: {
    maxWidth: '100%',
    fontSize: 12,
    fontWeight: '900',
    textShadowRadius: 3,
    textShadowColor: '#071219',
    textShadowOffset: { width: 0, height: 1 },
  },
  compactName: { fontSize: 11, lineHeight: 13 },
  pendingDice: { fontSize: 11, fontWeight: '700' },
  timer: {
    borderRadius: 4, paddingHorizontal: 4,
    fontSize: 10, fontWeight: '900', fontVariant: ['tabular-nums'],
  },
  diceDock: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1.25 },
  readyDiceDock: { borderWidth: 2.5 },
  rollCue: { position: 'absolute', bottom: '100%', right: -1, width: 112, marginBottom: 3, alignItems: 'flex-end' },
  rollCueLabel: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7,
    backgroundColor: THEME.brassHighlight, color: THEME.textOnCream,
    fontSize: 11, lineHeight: 14, fontWeight: '900',
  },
  rollCueArrow: {
    alignSelf: 'flex-end', marginRight: 14, width: 0, height: 0,
    borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 6,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: THEME.brassHighlight,
  },
});
