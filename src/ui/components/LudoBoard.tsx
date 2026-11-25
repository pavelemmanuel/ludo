import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import Svg, {
  Polygon,
  Rect,
} from 'react-native-svg';
import { hasColorBlockadeAt } from '../../engine/moves';
import {
  BASE_SLOT_COORDS,
  COLOR_START_OFFSETS,
  FINISH_GOAL_COORDS,
  getBoardIndex,
  getPawnBaseCoordinate,
  getPawnPathCoordinate,
  HOME_PATH_COORDS,
  isProtectedSquare,
  MAIN_TRACK_COORDS,
  PLAYER_COLORS,
  STAR_SQUARE_INDICES,
} from '../../engine/rulesets';
import { LegalAction, Match, Pawn, PlayerColor } from '../../engine/types';
import { BOARD_THEMES } from '../theme/appearance';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { BOARD_BASE_ARTWORK, COAST_SLATE, getBoardPawnMetrics } from '../theme/tabletopAssets';
import { PLAYER_PALETTES } from '../theme/tokens';
import { PawnToken } from './PawnToken';
import { getPawnHopKeyframes } from './pawnHop';

export interface AnimatingPawn {
  pawnId: string;
  color: PlayerColor;
  path: [number, number][];
  progress: Animated.Value;
}

interface LudoBoardProps {
  match: Match;
  boardSize: number;
  legalActions: LegalAction[];
  onSelectAction: (action: LegalAction) => void;
  onSelectMultipleActions: (actions: LegalAction[]) => void;
  captureShakeTrigger?: number;
  impactCoord?: [number, number] | null;
  animatingPawn?: AnimatingPawn | null;
  hiddenPawnId?: string;
  surfaceRef?: React.Ref<View>;
}

interface PositionedPawnGroup {
  key: string;
  row: number;
  col: number;
  color: PlayerColor;
  pawns: Pawn[];
  action: LegalAction | undefined;
  isBlockade: boolean;
}

export const LudoBoard: React.FC<LudoBoardProps> = ({
  match,
  boardSize,
  legalActions,
  onSelectAction,
  onSelectMultipleActions,
  captureShakeTrigger = 0,
  impactCoord = null,
  animatingPawn = null,
  hiddenPawnId,
  surfaceRef,
}) => {
  const { appearance: { board, pawn } } = usePawnPreferences();
  const theme = BOARD_THEMES[board];
  const isCoast = board === 'coast';
  const isCourt = board === 'court';
  const isArcade = board === 'arcade';
  const isGarden = board === 'garden';
  const hasOpenCorners = isCoast || isGarden;
  const baseArtwork = BOARD_BASE_ARTWORK[board];
  const framePadding = Math.min(8, Math.floor(boardSize / 15));
  const innerBoardSize = Math.max(1, boardSize - framePadding * 2);
  const cellSize = innerBoardSize / 15;
  const { size: tokenSize, anchor: pawnAnchor } = getBoardPawnMetrics(cellSize, pawn);
  const [startRow, startCol] = animatingPawn?.path[0] ?? [0, 0];
  const waypoints = animatingPawn && getPawnHopKeyframes(animatingPawn.path);
  const moveTransform = animatingPawn && waypoints ? [
    { translateX: animatingPawn.progress.interpolate({
      inputRange: waypoints.map(({ step }) => step),
      outputRange: waypoints.map(({ col }) => (col - startCol) * cellSize),
    }) },
    { translateY: animatingPawn.progress.interpolate({
      inputRange: waypoints.map(({ step }) => step),
      outputRange: waypoints.map(({ row }) => (row - startRow) * cellSize),
    }) },
  ] : [];

  const shakeX = useRef(new Animated.Value(0)).current;
  const shakeY = useRef(new Animated.Value(0)).current;
  const rippleScale = useRef(new Animated.Value(0.6)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const [rippleCoord, setRippleCoord] = useState<[number, number] | null>(null);

  // Micro board shake on capture (±2.5px damped decay)
  useEffect(() => {
    if (captureShakeTrigger <= 0) return;
    Animated.sequence([
      Animated.parallel([
        Animated.timing(shakeX, { toValue: -2.5, duration: 35, useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: 2.5, duration: 35, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(shakeX, { toValue: 2.5, duration: 35, useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: -2, duration: 35, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(shakeX, { toValue: -1.5, duration: 35, useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: 1, duration: 35, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(shakeX, { toValue: 0, duration: 35, useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: 0, duration: 35, useNativeDriver: true }),
      ]),
    ]).start();
  }, [captureShakeTrigger, shakeX, shakeY]);

  // Impact / landing ripple ring
  useEffect(() => {
    if (!impactCoord) return;
    setRippleCoord(impactCoord);
    rippleScale.setValue(0.55);
    rippleOpacity.setValue(0.9);
    Animated.parallel([
      Animated.timing(rippleScale, {
        toValue: 1.9,
        duration: 240,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(rippleOpacity, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start(() => setRippleCoord(null));
  }, [impactCoord, rippleScale, rippleOpacity]);

  // Build map of track index -> [row, col]
  const trackIndexByCoord = new Map<string, number>();
  MAIN_TRACK_COORDS.forEach(([r, c], idx) => {
    trackIndexByCoord.set(`${r},${c}`, idx);
  });

  // Build map of home path -> { color, step }
  const homePathByCoord = new Map<string, { color: PlayerColor; step: number }>();
  for (const color of PLAYER_COLORS) {
    HOME_PATH_COORDS[color].forEach(([r, c], idx) => {
      homePathByCoord.set(`${r},${c}`, { color, step: idx });
    });
  }

  // Group pawns by visual cell & color
  const groupsMap = new Map<string, PositionedPawnGroup>();

  for (const player of match.players) {
    if (player.forfeited) continue;
    player.pawns.forEach((pawn) => {
      if (pawn.state === 'PRISONER') return;
      if (pawn.id === animatingPawn?.pawnId || pawn.id === hiddenPawnId) return;

      let row = 0;
      let col = 0;
      let groupKey = '';
      let isBlockade = false;

      if (pawn.state === 'BASE') {
        const [br, bc] = getPawnBaseCoordinate(player, pawn);
        row = br;
        col = bc;
        groupKey = `BASE_${pawn.id}`;
      } else if (pawn.state === 'TRACK') {
        const boardIdx = getBoardIndex(pawn.color, pawn.progress);
        if (boardIdx === null) return;
        const [tr, tc] = MAIN_TRACK_COORDS[boardIdx];
        row = tr;
        col = tc;
        groupKey = `TRACK_${boardIdx}_${pawn.color}`;
        isBlockade = hasColorBlockadeAt(match, boardIdx, pawn.color);
      } else if (pawn.state === 'HOME_PATH') {
        const [hr, hc] = getPawnPathCoordinate(pawn.color, pawn.progress);
        row = hr;
        col = hc;
        groupKey = `HOME_${pawn.color}_${pawn.progress}`;
      } else if (pawn.state === 'FINISHED') {
        const [fr, fc] = FINISH_GOAL_COORDS[pawn.color];
        row = fr;
        col = fc;
        groupKey = `FINISH_${pawn.color}`;
      }

      const existing = groupsMap.get(groupKey);
      // Pawns in the same color stack have the same move. Use the first
      // eligible pawn in roster order for both the stack and its square.
      const action = existing?.action ?? legalActions.find((a) => a.pawnId === pawn.id);
      if (existing) {
        existing.pawns.push(pawn);
        existing.action = action;
        existing.isBlockade = existing.isBlockade || isBlockade;
      } else {
        groupsMap.set(groupKey, {
          key: groupKey,
          row,
          col,
          color: pawn.color,
          pawns: [pawn],
          action,
          isBlockade,
        });
      }
    });
  }

  const coordGroups = new Map<string, PositionedPawnGroup[]>();
  for (const g of groupsMap.values()) {
    const cKey = `${g.row},${g.col}`;
    const list = coordGroups.get(cKey) || [];
    list.push(g);
    coordGroups.set(cKey, list);
  }

  const renderBaseZone = (
    color: PlayerColor,
    startRow: number,
    startCol: number
  ) => {
    const palette = PLAYER_PALETTES[color];
    const boxSize = cellSize * 6;
    const innerMargin = cellSize * (isCoast ? 0.09 : theme.homeTray ? 0.18 : isCourt ? 0.57 : 0.8);
    const innerCardSize = boxSize - innerMargin * 2;
    const trayInset = innerCardSize * 0.15;
    const socketSize = cellSize * 1.35;

    return (
      <View
        key={`base_${color}`}
        style={[
          styles.baseZone,
          {
            top: startRow * cellSize,
            left: startCol * cellSize,
            width: boxSize,
            height: boxSize,
            backgroundColor: isCoast || theme.homeTray ? 'transparent' : theme.colors[color],
            borderColor: isCoast || theme.homeTray ? 'transparent' : theme.line,
          },
        ]}
      >
        <View
          style={[
            styles.baseInnerWhite,
            {
              top: innerMargin,
              left: innerMargin,
              width: innerCardSize,
              height: innerCardSize,
              borderRadius: Math.round(innerCardSize * (isArcade ? 0.04 : 0.19)),
              backgroundColor: isCoast ? 'transparent' : isCourt ? palette.softTint : '#FFFFFF',
              ...((isCoast || theme.homeTray) && styles.islandInset),
            },
          ]}
        >
          {baseArtwork && (
            <Image
              source={baseArtwork}
              accessible={false}
              style={styles.basePainting}
              resizeMode="stretch"
              fadeDuration={0}
            />
          )}
          {theme.homeTray && (
            <LinearGradient
              pointerEvents="none"
              colors={[palette.light, theme.colors[color]]}
              style={[styles.trayInlay, {
                top: trayInset,
                left: trayInset,
                right: trayInset,
                bottom: trayInset,
                borderColor: palette.dark,
                borderRadius: innerCardSize * 0.12,
              }]}
            />
          )}
          {BASE_SLOT_COORDS[color].map(([row, col], idx) => (
            <View
              key={`slot_ring_${color}_${idx}`}
              style={[
                styles.socketRing,
                {
                  width: socketSize,
                  height: isCoast ? socketSize * 0.64 : socketSize,
                  borderRadius: socketSize / 2,
                  borderColor: isCoast || theme.homeTray ? palette.dark : theme.colors[color],
                  backgroundColor: theme.homeTray ? `${palette.dark}B3` : isCoast || isArcade ? theme.colors[color] : isCourt ? palette.softTint : '#FFFFFF',
                  borderWidth: isArcade || theme.homeTray ? 1 : Math.max(2, cellSize * 0.08),
                  top: (row - startRow + 0.5) * cellSize - innerMargin - socketSize * (isCoast ? 0.32 : 0.5),
                  left: (col - startCol + 0.5) * cellSize - innerMargin - socketSize / 2,
                },
              ]}
            />
          ))}
        </View>
      </View>
    );
  };

  const renderStarSvg = (fillColor: string, size: number) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"
        fill={fillColor}
      />
    </Svg>
  );

  return (
    <Animated.View
      style={[
        styles.boardOuterFrame,
        {
          backgroundColor: theme.frame,
          borderColor: theme.rim,
          borderRadius: isArcade ? 8 : 24,
          width: boardSize,
          height: boardSize,
          padding: framePadding,
          transform: [{ translateX: shakeX }, { translateY: shakeY }],
        },
        hasOpenCorners && styles.openWaterFrame,
      ]}
    >
      <View
        ref={surfaceRef}
        collapsable={false}
        style={[
          styles.innerBoardSurface,
          {
            width: innerBoardSize,
            height: innerBoardSize,
            backgroundColor: theme.surface,
            borderColor: theme.line,
            borderRadius: isArcade ? 3 : 18,
          },
          hasOpenCorners && styles.openWaterSurface,
        ]}
      >
        <View
          pointerEvents="box-none"
          style={[styles.boardArtwork, { borderRadius: isArcade ? 2 : 17 }, hasOpenCorners && styles.openWaterArtwork]}
        >
          {isCoast && (
            <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
              <View style={[styles.jetty, { top: cellSize * 6 + 4, width: innerBoardSize, height: cellSize * 3 }]} />
              <View style={[styles.jetty, { left: cellSize * 6, top: 4, height: innerBoardSize, width: cellSize * 3 }]} />
              <Image source={COAST_SLATE} fadeDuration={0} style={[styles.jetty, { top: cellSize * 6, width: innerBoardSize, height: cellSize * 3 }]} />
              <Image source={COAST_SLATE} fadeDuration={0} style={[styles.jetty, { left: cellSize * 6, height: innerBoardSize, width: cellSize * 3 }]} />
            </View>
          )}
          {isGarden && (
            <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
              <View style={[styles.gardenTrack, {
                top: cellSize * 5.77, left: -cellSize * 0.23,
                width: cellSize * 15.46, height: cellSize * 3.46,
                backgroundColor: theme.surface, borderColor: theme.rim,
              }]} />
              <View style={[styles.gardenTrack, {
                left: cellSize * 5.77, top: -cellSize * 0.23,
                width: cellSize * 3.46, height: cellSize * 15.46,
                backgroundColor: theme.surface, borderColor: theme.rim,
              }]} />
            </View>
          )}

          {/* 4 Corner Bases */}
          {renderBaseZone('RED', 0, 0)}
          {renderBaseZone('GREEN', 0, 9)}
          {renderBaseZone('YELLOW', 9, 9)}
          {renderBaseZone('BLUE', 9, 0)}

          {/* Center 3x3 Finish Area with 4 Color Triangles */}
          <View
            style={{
              position: 'absolute',
              top: 6 * cellSize,
              left: 6 * cellSize,
              width: 3 * cellSize,
              height: 3 * cellSize,
              zIndex: 10,
            }}
          >
            <Svg width={3 * cellSize} height={3 * cellSize}>
              {/* Left Triangle - Red */}
              <Polygon
                points={`0,0 ${1.5 * cellSize},${1.5 * cellSize} 0,${3 * cellSize}`}
                fill={theme.colors.RED}
                stroke={theme.line}
                strokeWidth={1}
              />
              {/* Top Triangle - Green */}
              <Polygon
                points={`0,0 ${3 * cellSize},0 ${1.5 * cellSize},${1.5 * cellSize}`}
                fill={theme.colors.GREEN}
                stroke={theme.line}
                strokeWidth={1}
              />
              {/* Right Triangle - Yellow */}
              <Polygon
                points={`${3 * cellSize},0 ${3 * cellSize},${3 * cellSize} ${1.5 * cellSize},${1.5 * cellSize}`}
                fill={theme.colors.YELLOW}
                stroke={theme.line}
                strokeWidth={1}
              />
              {/* Bottom Triangle - Blue */}
              <Polygon
                points={`0,${3 * cellSize} ${3 * cellSize},${3 * cellSize} ${1.5 * cellSize},${1.5 * cellSize}`}
                fill={theme.colors.BLUE}
                stroke={theme.line}
                strokeWidth={1}
              />
              {/* Center border frame */}
              <Rect
                x={0}
                y={0}
                width={3 * cellSize}
                height={3 * cellSize}
                fill="none"
                stroke={theme.line}
                strokeWidth={1.5}
              />
            </Svg>
          </View>

          {/* 52 Main Track Squares + 20 Home Path Squares */}
          {Array.from({ length: 15 }).map((_, r) =>
            Array.from({ length: 15 }).map((__, c) => {
              const key = `${r},${c}`;
              const trackIdx = trackIndexByCoord.get(key);
              const homeCell = homePathByCoord.get(key);
              if (trackIdx === undefined && !homeCell) {
                return null;
              }

              const neutralTile = (r + c) % 2 === 0 ? theme.track : theme.alternateTrack;
              let cellBg = neutralTile;
              let iconNode: React.ReactNode = null;
              const iconSize = Math.max(1, Math.min(12, Math.floor(cellSize)), Math.round(cellSize * 0.58));

              if (homeCell) {
                cellBg = theme.colors[homeCell.color];
              } else if (trackIdx !== undefined) {
                // Check if starting square
                for (const colColor of PLAYER_COLORS) {
                  if (COLOR_START_OFFSETS[colColor] === trackIdx) {
                    cellBg = theme.colors[colColor];
                  }
                }
                if (isProtectedSquare(trackIdx, match.rules)) {
                  const starColor = STAR_SQUARE_INDICES.has(trackIdx) ? theme.star : '#FFFFFF';
                  iconNode = renderStarSvg(starColor, iconSize);
                }
              }

              const insetColor = isCoast && cellBg !== neutralTile ? cellBg : undefined;
              const cellGroups = coordGroups.get(key) || [];
              const cellActions = cellGroups.flatMap(({ action }) => action ? [action] : []);

              return (
                <Pressable
                  key={`cell_${key}`}
                  disabled={cellActions.length === 0}
                  onPress={() => {
                    if (cellActions.length === 1) {
                      onSelectAction(cellActions[0]);
                    } else if (cellActions.length > 1) {
                      onSelectMultipleActions(cellActions);
                    }
                  }}
                  style={[
                    styles.trackCell,
                    {
                      top: r * cellSize,
                      left: c * cellSize,
                      width: cellSize,
                      height: cellSize,
                      backgroundColor: isCoast ? `${neutralTile}AA` : cellBg,
                      borderColor: theme.line,
                      borderRadius: isCoast ? 3 : 0,
                    },
                  ]}
                >
                  {insetColor && <View pointerEvents="none" style={[styles.tileInlay, { backgroundColor: insetColor }]} />}
                  {iconNode}
                </Pressable>
              );
            })
          )}
        </View>

        {/* Landing / Capture Ripple Ring */}
        {rippleCoord && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rippleRing,
              {
                width: cellSize * 0.9,
                height: cellSize * 0.9,
                borderRadius: cellSize * 0.45,
                top: (rippleCoord[0] + 0.5) * cellSize - cellSize * 0.45,
                left: (rippleCoord[1] + 0.5) * cellSize - cellSize * 0.45,
                transform: [{ scale: rippleScale }],
                opacity: rippleOpacity,
              },
            ]}
          />
        )}

        {/* Render All Positioned Pawn Groups */}
        {Array.from(coordGroups.values()).map((cohabitingList) =>
          cohabitingList.map((group, idxInCell) => {
            const totalInCell = cohabitingList.length;
            const offsetStep = totalInCell > 1 ? cellSize * 0.16 : 0;
            const offsetX =
              totalInCell > 1
                ? (idxInCell - (totalInCell - 1) / 2) * offsetStep
                : 0;
            const offsetY =
              totalInCell > 1
                ? (idxInCell - (totalInCell - 1) / 2) * offsetStep
                : 0;

            const pSize =
              totalInCell > 1 ? Math.max(Math.min(18, tokenSize), Math.round(tokenSize * 0.8)) : tokenSize;
            const pHeight = Math.round(pSize * 1.25);
            const centerTop =
              (group.row + 0.5) * cellSize - pHeight * pawnAnchor + offsetY;
            const centerLeft =
              (group.col + 0.5) * cellSize - pSize / 2 + offsetX;
            const { action } = group;
            const isSelectable = Boolean(action);

            return (
              <View
                key={group.key}
                style={{
                  position: 'absolute',
                  top: centerTop,
                  left: centerLeft,
                  zIndex: isSelectable ? 30 : 15,
                }}
              >
                <PawnToken
                  color={group.color}
                  size={pSize}
                  count={group.pawns.length}
                  isBlockade={group.isBlockade}
                  isSelectable={isSelectable}
                  onPress={action ? () => onSelectAction(action) : undefined}
                />
              </View>
            );
          })
        )}

        {/* Real-time Cell-by-Cell Step Animating Pawn */}
        {animatingPawn && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top:
                (startRow + 0.5) * cellSize -
                Math.round(tokenSize * 1.25) * pawnAnchor,
              left: (startCol + 0.5) * cellSize - tokenSize / 2,
              transform: moveTransform,
              zIndex: 100,
            }}
          >
            <PawnToken
              color={animatingPawn.color}
              size={tokenSize}
              count={1}
              isSelectable={false}
            />
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  boardOuterFrame: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#EBF1FB',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 12,
  },
  openWaterFrame: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  openWaterSurface: { backgroundColor: 'transparent', borderColor: 'transparent' },
  boardArtwork: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  openWaterArtwork: { overflow: 'visible' },
  jetty: { position: 'absolute', backgroundColor: '#234956', borderRadius: 4 },
  gardenTrack: { position: 'absolute', borderWidth: 2, borderRadius: 8 },
  tileInlay: { position: 'absolute', top: 2, right: 2, bottom: 2, left: 2, borderRadius: 3 },
  basePainting: { position: 'absolute', width: '100%', height: '100%' },
  islandInset: { borderRadius: 0, backgroundColor: 'transparent', shadowOpacity: 0, elevation: 0 },
  trayInlay: { position: 'absolute', borderWidth: 1.5 },
  innerBoardSurface: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#334155',
  },
  baseZone: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: '#334155',
  },
  baseInnerWhite: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  socketRing: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  trackCell: {
    position: 'absolute',
    borderWidth: 0.75,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rippleRing: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: '#FFD54F',
    backgroundColor: 'rgba(255, 213, 79, 0.28)',
    zIndex: 25,
  },
});
