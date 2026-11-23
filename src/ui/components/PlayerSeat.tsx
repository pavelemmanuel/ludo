import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LegalAction, Match, Player } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { CONTROL_THEMES, ControlStyle } from '../theme/appearance';
import type { PawnStyle } from '../theme/appearance';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { PLAYER_CONTROL_ARTWORK } from '../theme/tabletopAssets';
import { PLAYER_PALETTES } from '../theme/tokens';
import { InteractiveDice } from './InteractiveDice';
import { PawnArtwork } from './PawnToken';
import { PlayerAvatar } from './PlayerAvatar';
import { PrisonCamp, PrisonFlightSlot } from './PrisonCamp';

interface PlayerSeatProps {
  player: Player;
  isActive: boolean;
  match: Match;
  isRolling: boolean;
  diceValue: number | null;
  previousDiceValue?: number;
  canRoll: boolean;
  onRoll: () => void;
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
  player, isActive, match, isRolling, diceValue, previousDiceValue,
  canRoll, onRoll, remainingSeconds, t, legalActions, onSelectAction, flightSlot,
}: PlayerSeatProps) {
  const { appearance: { controls } } = usePawnPreferences();
  const [compact, setCompact] = useState(false);
  const theme = CONTROL_THEMES[controls];
  const palette = PLAYER_PALETTES[player.color];
  const isHuman = player.type === 'HUMAN';
  const portraitSize = compact ? 24 : 30;
  const portraitRadius = controls === 'crest' || controls === 'meadow'
    ? portraitSize / 2
    : controls === 'console' ? 4 : theme.radius;

  return (
    <View style={[styles.seat, player.forfeited && styles.forfeited]}>
      <View
        onLayout={(event) => setCompact(event.nativeEvent.layout.width < 166)}
        style={[styles.dock, compact && styles.compactDock]}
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
            accessibilityLabel={`${player.name}, ${t.colorNames[player.color]}`}
            numberOfLines={compact ? 2 : 1}
            style={[styles.name, compact && styles.compactName, { color: theme.ink }]}
          >
            {player.name}
          </Text>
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
            borderColor: isActive ? palette.light : `${theme.edge}80`,
            borderRadius: controls === 'harbor' ? 22 : theme.diceRadius,
          },
        ]}>
          {isActive ? (
            <InteractiveDice
              color={player.color}
              controlStyle={controls}
              diceValue={diceValue}
              previousDiceValue={previousDiceValue}
              isRolling={isRolling}
              canRoll={canRoll}
              onRoll={onRoll}
              accessibilityLabel={t.rollDice}
              size={36}
            />
          ) : <EmptyDie controls={controls} />}
          {canRoll && (
            <View pointerEvents="none" style={[styles.readyLight, { backgroundColor: palette.light }]} />
          )}
        </View>
      </View>

      <PrisonCamp
        campOwner={player}
        match={match}
        legalActions={legalActions}
        onSelectAction={onSelectAction}
        flightSlot={flightSlot}
        t={t}
        compact
      />
    </View>
  );
}

const styles = StyleSheet.create({
  seat: { flex: 1, minWidth: 0, gap: 4 },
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
  artwork: { width: '100%', height: '100%' },
  avatarWrap: { position: 'relative' },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  botBadge: {
    position: 'absolute', bottom: -4, alignSelf: 'center',
    borderRadius: 4, paddingHorizontal: 3, fontSize: 8, fontWeight: '900',
  },
  identity: { flex: 1, minWidth: 0, gap: 2, alignItems: 'flex-start' },
  name: {
    maxWidth: '100%',
    fontSize: 12,
    fontWeight: '900',
    textShadowRadius: 3,
    textShadowColor: '#071219',
    textShadowOffset: { width: 0, height: 1 },
  },
  compactName: { fontSize: 11, lineHeight: 13 },
  timer: {
    borderRadius: 4, paddingHorizontal: 4,
    fontSize: 10, fontWeight: '900', fontVariant: ['tabular-nums'],
  },
  diceDock: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1.25 },
  readyLight: { position: 'absolute', top: 2, right: 2, borderRadius: 3, width: 5, height: 5 },
});
