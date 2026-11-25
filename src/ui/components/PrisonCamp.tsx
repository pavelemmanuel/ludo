import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LegalAction, Match, Pawn, Player } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { CONTROL_THEMES, ControlStyle } from '../theme/appearance';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { COAST_SLATE } from '../theme/tabletopAssets';
import { THEME } from '../theme/tokens';
import { PawnToken } from './PawnToken';

export interface PrisonFlightSlot {
  pawnId: string;
  slotRef: React.Ref<View>;
  departingCampId?: string;
}

interface PrisonCampProps {
  campOwner: Player;
  match: Match;
  legalActions: LegalAction[];
  onSelectAction: (action: LegalAction) => void;
  t: Translations;
  compact?: boolean;
  compactWidth?: number;
  flightSlot?: PrisonFlightSlot;
}

function CampMark({ controls }: { controls: ControlStyle }) {
  const stroke = CONTROL_THEMES[controls].mutedInk;
  return (
    <Svg accessible={false} width={13} height={13} viewBox="0 0 18 18" fill="none" stroke={stroke} strokeWidth={1.45}>
      {controls === 'classic' && <>
        <Rect x={4} y={8} width={10} height={7} rx={1.8} />
        <Path d="M6 8V6a3 3 0 0 1 6 0v2m-3 3v1.6" strokeLinecap="round" />
      </>}
      {controls === 'harbor' && <>
        <Circle cx={9} cy={4.5} r={1.55} />
        <Path d="M9 6v9m-3-6h6m-8 1c0 3 2 5 5 5s5-2 5-5" strokeLinecap="round" />
      </>}
      {controls === 'crest' && <Path d="M4 15V8a5 5 0 0 1 10 0v7Zm3 0V6m4 9V6" strokeLinejoin="round" />}
      {controls === 'console' && <Path d="M2.5 5V3h4m5 0h4v2m0 8v2h-4m-5 0h-4v-2M5 9h8m-4-3v6" />}
      {controls === 'meadow' && <Path d="M4 14V7a2.5 2.5 0 0 1 5 0v7m0-7a2.5 2.5 0 0 1 5 0v7M3 14h12" strokeLinecap="round" />}
      {controls === 'sugar' && <Path d="M3 9a6 6 0 0 1 12 0H3Zm2 1 1 5h6l1-5" strokeLinejoin="round" />}
    </Svg>
  );
}

function ClosedCell({ shape, color }: { shape: string; color: string }) {
  return (
    <Svg accessible={false} width={15} height={15} viewBox="0 0 18 18" fill="none" stroke={color} strokeWidth={1.2} opacity={0.72}>
      {shape === 'ring' && <Circle cx={9} cy={9} r={3.5} />}
      {shape === 'porthole' && <>
        <Circle cx={9} cy={9} r={5} />
        <Path d="M5 7h8M4.5 10.5h9" />
      </>}
      {shape === 'arch' && <Path d="M5 14V7a4 4 0 0 1 8 0v7H5Zm4 0V4" />}
      {shape === 'grid' && <Path d="M4 4h10v10H4zm1 5h8m-4-4v8" />}
      {shape === 'hedge' && <Path d="M4.5 12.5c0-5 3-7.5 9-8-.5 6-3 9-8 9m0 0 4.5-4.5" strokeLinecap="round" />}
      {shape === 'cup' && <Path d="M4 7.5h10l-2 6H6l-2-6Z" strokeLinejoin="round" />}
    </Svg>
  );
}

export function PrisonCamp({
  campOwner, match, legalActions, onSelectAction, t, compact = false, compactWidth, flightSlot,
}: PrisonCampProps) {
  const { appearance: { controls } } = usePawnPreferences();
  if (match.rules.captureAction !== 'IMPRISON_IN_CAMP') return null;

  const theme = CONTROL_THEMES[controls];
  const { prison } = theme;
  const prisoners: Pawn[] = [];
  for (const player of match.players) {
    for (const pawn of player.pawns) {
      if (
        (pawn.state === 'PRISONER' && pawn.prisonCampOwnerId === campOwner.id) ||
        (pawn.id === flightSlot?.pawnId && campOwner.id === flightSlot.departingCampId)
      ) {
        prisoners.push(pawn);
      }
    }
  }

  const slotSize = compact ? 23 : 29;
  const slotsPerRow = compactWidth === undefined
    ? 4
    : Math.max(4, Math.min(prisoners.length, Math.floor((compactWidth - 7) / (slotSize + 4))));
  const rows = Math.max(1, Math.ceil(prisoners.length / slotsPerRow));

  return (
    <View style={[
      styles.camp,
      compactWidth !== undefined && styles.shortCamp,
      { borderRadius: prison.radius, borderColor: prison.edge, backgroundColor: prison.panel },
      controls === 'console' && styles.consoleCamp,
    ]}>
      {controls === 'harbor' && (
        <View pointerEvents="none" style={[styles.texture, { borderRadius: prison.radius - 1 }]}>
          <Image source={COAST_SLATE} resizeMode="cover" fadeDuration={0} style={styles.slate} />
        </View>
      )}

      <View style={[styles.header, controls === 'crest' && styles.crestHeader]}>
        <CampMark controls={controls} />
        <Text style={[styles.title, { color: theme.mutedInk }]} numberOfLines={1}>{t.prisonCampLabel}</Text>
        {prisoners.length > 0 && (
          <Text style={[styles.count, { color: theme.ink, backgroundColor: prison.cell }]}>{prisoners.length}</Text>
        )}
      </View>

      <View style={styles.sockets}>
        {Array.from({ length: rows }, (_, row) => (
          <View key={row} style={styles.socketsRow}>
            {Array.from({ length: slotsPerRow }, (_, column) => {
              const prisoner = prisoners[row * slotsPerRow + column];
              const flyingPawn = prisoner !== undefined && prisoner.id === flightSlot?.pawnId;
              const visiblePawn = flyingPawn ? undefined : prisoner;
              const releaseAction = visiblePawn && legalActions.find(
                (action) => action.type === 'RELEASE_PRISONER' && action.pawnId === visiblePawn.id
              );

              return (
                <View
                  key={column}
                  ref={flyingPawn ? flightSlot?.slotRef : undefined}
                  collapsable={false}
                  style={[
                    styles.socket,
                    {
                      width: slotSize,
                      height: slotSize,
                      borderColor: releaseAction ? THEME.brassHighlight : prison.edge,
                      backgroundColor: prison.cell,
                    },
                    prison.shape === 'grid' ? styles.gridSocket : styles.roundSocket,
                    prison.shape === 'arch' && styles.archSocket,
                    prison.shape === 'porthole' && styles.portholeSocket,
                  ]}
                >
                  {visiblePawn ? (
                    <PawnToken
                      color={visiblePawn.color}
                      size={slotSize - 4}
                      isSelectable={Boolean(releaseAction)}
                      showBeacon={false}
                      label={releaseAction ? `${t.actionReleasePrisoner} · ${t.colorNames[visiblePawn.color]}` : undefined}
                      onPress={releaseAction ? () => onSelectAction(releaseAction) : undefined}
                    />
                  ) : <ClosedCell shape={prison.shape} color={theme.mutedInk} />}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  camp: { position: 'relative', borderWidth: 1, paddingVertical: 4, paddingHorizontal: 4, gap: 3 },
  shortCamp: { paddingVertical: 2, gap: 2 },
  consoleCamp: { borderLeftWidth: 2, borderBottomWidth: 2 },
  texture: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  slate: { width: '100%', height: '100%', opacity: 0.23 },
  header: { minHeight: 14, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 1 },
  crestHeader: { justifyContent: 'center' },
  title: { flexShrink: 1, fontSize: 10, fontWeight: '800' },
  count: {
    minWidth: 14, borderRadius: 4, paddingHorizontal: 3,
    fontSize: 10, fontWeight: '900', textAlign: 'center', fontVariant: ['tabular-nums'],
  },
  sockets: { gap: 4, alignItems: 'center' },
  socketsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  socket: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  roundSocket: { borderRadius: 30 },
  portholeSocket: { borderWidth: 2 },
  archSocket: { borderTopLeftRadius: 9, borderTopRightRadius: 9, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  gridSocket: { borderRadius: 3, borderBottomWidth: 2 },
});
