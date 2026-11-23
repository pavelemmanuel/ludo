import React from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LegalAction, Match, Player } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { CONTROL_THEMES, ControlStyle } from '../theme/appearance';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { COAST_SLATE, COURT_INLAY, TABLETOP_BACKDROPS } from '../theme/tabletopAssets';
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

const DOCK_ART = { harbor: COAST_SLATE, crest: TABLETOP_BACKDROPS.court, console: TABLETOP_BACKDROPS.arcade };
const AVATAR_PAWNS = { harbor: 'sailor', crest: 'royal', console: 'pin' } as const;

function EmptyDie({ controls }: { controls: ControlStyle }) {
  const theme = CONTROL_THEMES[controls];
  const color = controls === 'crest' ? theme.socket : theme.mutedInk;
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
  const { width } = useWindowDimensions();
  const theme = CONTROL_THEMES[controls];
  const palette = PLAYER_PALETTES[player.color];
  const isHuman = player.type === 'HUMAN';
  const isHarbor = controls === 'harbor';
  const isCrest = controls === 'crest';
  const isConsole = controls === 'console';
  const inlineName = !isHarbor && !isCrest;
  const tightInline = inlineName && width < 360;
  const art = controls === 'classic' ? null : DOCK_ART[controls];

  const name = (
    <Text
      accessibilityLabel={`${player.name}, ${t.colorNames[player.color]}`}
      numberOfLines={1}
      style={[styles.name, { color: theme.ink }, inlineName ? styles.inlineName : styles.centeredName, isConsole && styles.consoleName]}
    >
      {player.name}
    </Text>
  );

  return (
    <View style={[styles.seat, player.forfeited && styles.forfeited]}>
      <View style={[
        styles.dock,
        {
          backgroundColor: theme.panel,
          borderColor: isActive ? palette.light : theme.edge,
          borderRadius: theme.radius,
        },
        isConsole && styles.consoleDock,
      ]}>
        {art && (
          <View pointerEvents="none" style={[styles.dockArt, { borderRadius: theme.radius - 1 }]}>
            <Image source={art} resizeMode="cover" fadeDuration={0} style={[
              styles.artwork, { opacity: isCrest ? 0.55 : isHarbor ? 0.21 : 0.28 },
            ]} />
          </View>
        )}

        {isCrest && (
          <View style={[styles.crestRibbon, {
            backgroundColor: theme.identity,
            borderColor: theme.edge,
            borderLeftColor: palette.light,
          }]}>
            {name}
          </View>
        )}

        <View style={[styles.controlsRow, isCrest && styles.crestRow, isHarbor && styles.harborRow, tightInline && styles.tightRow]}>
          <View style={styles.avatarWrap}>
            <View style={[
              styles.avatar,
              {
                backgroundColor: controls === 'classic' ? palette.dark : theme.identity,
                borderColor: isCrest ? theme.edge : palette.light,
                borderRadius: isCrest ? 20 : isHarbor ? 5 : 8,
              },
              isCrest && styles.crestAvatar,
              tightInline && styles.tightAvatar,
            ]}>
              {controls === 'classic' ? (
                <PlayerAvatar
                  color={player.color}
                  size={tightInline ? 21 : 26}
                  isAI={!isHuman}
                  avatarType={player.color === 'RED' || player.color === 'YELLOW' ? 'gentleman' : 'captain'}
                />
              ) : (
                <PawnArtwork color={player.color} size={isCrest ? 26 : tightInline ? 18 : 22} style={AVATAR_PAWNS[controls]} />
              )}
            </View>
            {!isHuman && (
              <View style={[styles.botBadge, { backgroundColor: theme.socket, borderColor: theme.edge }]}>
                <Text style={[styles.botText, { color: theme.ink }]}>AI</Text>
              </View>
            )}
          </View>

          {inlineName && name}
          <View style={[
            styles.diceDock,
            {
              backgroundColor: theme.socket,
              borderColor: isActive ? palette.light : theme.edge,
              borderRadius: theme.diceRadius,
            },
            isHarbor && styles.harborDice,
            isCrest && styles.crestDice,
            isConsole && styles.consoleDice,
            tightInline && styles.tightDice,
          ]}>
            {isCrest && (
              <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
                <Image source={COURT_INLAY} resizeMode="stretch" fadeDuration={0} style={styles.artwork} />
              </View>
            )}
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

        {isHarbor && (
          <View style={[styles.harborNameplate, { backgroundColor: theme.identity, borderTopColor: theme.edge, borderLeftColor: palette.light }]}>
            {name}
          </View>
        )}

        {isActive && remainingSeconds !== null && (
          <Text style={[
            styles.timer,
            { color: theme.ink, backgroundColor: remainingSeconds <= 8 ? '#A72832' : theme.socket, borderColor: theme.edge },
            isCrest && styles.crestTimer,
            isHarbor && styles.harborTimer,
          ]}>
            {remainingSeconds}s
          </Text>
        )}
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
  dock: { borderWidth: 1, position: 'relative' },
  consoleDock: { borderLeftWidth: 3, borderBottomWidth: 3 },
  dockArt: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  artwork: { width: '100%', height: '100%' },
  controlsRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 6 },
  tightRow: { paddingHorizontal: 3, gap: 3 },
  crestRow: { justifyContent: 'space-between', paddingHorizontal: 11, minHeight: 54 },
  harborRow: { justifyContent: 'space-between', paddingHorizontal: 9, minHeight: 54 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 30, height: 34, alignItems: 'center', justifyContent: 'center', borderWidth: 1.25 },
  crestAvatar: { width: 37, height: 37, borderWidth: 2 },
  tightAvatar: { width: 25 },
  botBadge: { position: 'absolute', left: -3, bottom: -4, borderWidth: 1, borderRadius: 4, paddingHorizontal: 2 },
  botText: { fontSize: 8, fontWeight: '900' },
  name: { fontSize: 13, fontWeight: '800' },
  inlineName: { flex: 1, minWidth: 0 },
  centeredName: { textAlign: 'center' },
  consoleName: { fontVariant: ['tabular-nums'], fontWeight: '900' },
  crestRibbon: { borderBottomWidth: 1, borderLeftWidth: 3, borderTopLeftRadius: 13, borderTopRightRadius: 13, paddingHorizontal: 6, paddingVertical: 3 },
  harborNameplate: {
    borderTopWidth: 1, borderLeftWidth: 3, borderBottomLeftRadius: 8, borderBottomRightRadius: 8,
    paddingHorizontal: 6, paddingVertical: 3,
  },
  diceDock: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1.25 },
  harborDice: { borderWidth: 2, borderBottomWidth: 3 },
  crestDice: { width: 48, height: 46, borderWidth: 0 },
  consoleDice: { borderLeftWidth: 2, borderBottomWidth: 2 },
  tightDice: { width: 41 },
  readyLight: { position: 'absolute', top: 2, right: 2, borderRadius: 3, width: 5, height: 5 },
  timer: {
    position: 'absolute', left: 5, bottom: -4, borderRadius: 4, borderWidth: 1,
    paddingHorizontal: 4, fontSize: 9, fontWeight: '900', fontVariant: ['tabular-nums'],
  },
  crestTimer: { left: '46%', bottom: 3 },
  harborTimer: { left: '44%', bottom: 27 },
});
