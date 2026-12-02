import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  LayoutChangeEvent,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { chooseAIAction } from '../../engine/ai';
import { getLegalActions } from '../../engine/moves';
import {
  getBoardIndex,
  getPawnBaseCoordinate,
  getPawnPathCoordinate,
  MAIN_TRACK_COORDS,
  PLAYER_COLORS,
  STAR_SQUARE_INDICES,
} from '../../engine/rulesets';
import {
  canPassTurn,
  executeAction,
  forfeitPlayer,
  handleTurnTimeout,
  rollWithForcedMove,
} from '../../engine/turn';
import { GameEvent, LegalAction, Match, TurnAction } from '../../engine/types';
import { getRulesetLabel, Translations } from '../../i18n/translations';
import { HostServer } from '../../lan/hostServer';
import type { HostToClientMessage } from '../../lan/protocol';
import { PeerClient } from '../../lan/peerClient';
import {
  clearSavedSingleDeviceMatch,
  saveSingleDeviceMatch,
} from '../../storage/matchStorage';
import { DICE_TUMBLE_MS } from '../components/diceGeometry';
import { AnimatingPawn, LudoBoard } from '../components/LudoBoard';
import { PawnFlight, PawnFlightAnimation } from '../components/PawnFlightAnimation';
import { PawnSettings } from '../components/PawnSettings';
import { PlayerSeat } from '../components/PlayerSeat';
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { feedback } from '../feedback/feedback';
import { CONTROL_THEMES } from '../theme/appearance';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { getLayoutMode, PLAYER_PALETTES } from '../theme/tokens';

interface GameScreenProps {
  initialMatch: Match;
  localPlayerId?: string;
  hostServer?: HostServer;
  peerClient?: PeerClient;
  t: Translations;
  onExitToHome: () => void;
}

type DiceRolledEvent = Extract<GameEvent, { type: 'DICE_ROLLED' }>;
type MatchUpdate = Pick<Extract<HostToClientMessage, { type: 'MATCH_STATE' }>, 'match' | 'events'>;
type BoardMove = AnimatingPawn & {
  kind: 'exit' | 'move';
  stepDuration: number;
  landing?: 'safe' | 'finish' | 'victory';
};

const DICE_RESULT_HOLD_MS = 100;
const PAWN_DURATION_SCALE = { slow: 2, normal: 1.5, fast: 1 };
const SCREEN_PADDING = 12;
const GAME_HEADER_HEIGHT = 56;
const COMPACT_GAME_HEADER_HEIGHT = 48;
const GAME_LAYOUT_GAP = 8;
const LANDSCAPE_SEAT_WIDTH = 140;

export const GameScreen: React.FC<GameScreenProps> = ({
  initialMatch,
  localPlayerId,
  hostServer,
  peerClient,
  t,
  onExitToHome,
}) => {
  const { width, height } = useWindowDimensions();
  const { speed: pawnSpeed, appearance } = usePawnPreferences();
  const [match, setMatch] = useState<Match>(initialMatch);
  const isTwoPlayer = match.players.length === 2;
  const diagonalPairs = match.seatMode === 'DIAGONAL_PAIRS';
  const faceToFace = match.playMode === 'SINGLE_DEVICE' && isTwoPlayer
    && match.players.every(({ type }) => type === 'HUMAN');
  const isTabletLandscape = !faceToFace && getLayoutMode(width, height) === 'tablet-landscape' && width >= 564;
  const [dicePresentation, setDicePresentation] = useState<{
    roll: DiceRolledEvent;
    isRolling: boolean;
    showSixBonus: boolean;
  } | null>(null);
  const [lastDiceByPlayer, setLastDiceByPlayer] = useState<Record<string, number>>(() => {
    const player = initialMatch.players[initialMatch.currentPlayerIndex];
    return player && initialMatch.diceValue !== null ? { [player.id]: initialMatch.diceValue } : {};
  });
  const [pendingMatchUpdates, setPendingMatchUpdates] = useState<MatchUpdate[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [screenSize, setScreenSize] = useState<{ width: number; height: number } | null>(null);
  const [portraitRailHeights, setPortraitRailHeights] = useState<{ top?: number; bottom?: number }>({});
  const [disambiguationActions, setDisambiguationActions] = useState<
    LegalAction[] | null
  >(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [captureShakeTrigger, setCaptureShakeTrigger] = useState(0);
  const [impactCoord, setImpactCoord] = useState<[number, number] | null>(null);
  const [showGameMenu, setShowGameMenu] = useState(false);
  const [boardMove, setBoardMove] = useState<BoardMove | null>(null);
  const [pawnFlights, setPawnFlights] = useState<PawnFlight[]>([]);
  const pawnFlight = pawnFlights[0];
  const [pendingTurnChange, setPendingTurnChange] = useState(false);
  const moveProgress = useRef(new Animated.Value(0)).current;
  const screenRef = useRef<View>(null);
  const boardSurfaceRef = useRef<View>(null);
  const prisonSlotRef = useRef<View>(null);

  const lastLanActionIntentAt = useRef(0);
  const diceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLanRollIntentAt = useRef(0);
  const boardScale = useRef(new Animated.Value(0.94)).current;
  const boardOpacity = useRef(new Animated.Value(0)).current;

  // Board Unfold & Settle entrance
  useEffect(() => {
    feedback.playTransition('match_start');
    Animated.parallel([
      Animated.timing(boardOpacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(boardScale, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.back(1.1)),
        useNativeDriver: true,
      }),
    ]).start();
  }, [boardOpacity, boardScale]);

  const currentPlayer = match.players[match.currentPlayerIndex];
  const isPresentingDice = dicePresentation !== null;
  const isMovingPawn = boardMove !== null || pawnFlights.length > 0;
  const isUpdatingMatch = pendingMatchUpdates.length > 0;
  const legalActions =
    match.status === 'SELECT_PAWN' && !isMovingPawn && !isPresentingDice && !isUpdatingMatch
      ? getLegalActions(match)
      : [];

  const isLocalTurn =
    match.playMode === 'SINGLE_DEVICE'
      ? currentPlayer?.type === 'HUMAN'
      : localPlayerId === currentPlayer?.id;

  const canRoll =
    match.status === 'ROLL_DICE' &&
    !isMovingPawn &&
    !isPresentingDice &&
    !isUpdatingMatch &&
    isLocalTurn;

  useEffect(() => () => {
    if (diceTimer.current !== null) clearTimeout(diceTimer.current);
  }, []);

  useEffect(() => {
    if (!pendingTurnChange || isMovingPawn) return;
    feedback.playTransition('turn_change');
    feedback.triggerHaptic('selection');
    setPendingTurnChange(false);
  }, [isMovingPawn, pendingTurnChange]);

  useEffect(() => {
    if (!boardMove) return;

    let cancelled = false;
    let progressListener: string | undefined;
    let lastLanding = 0;
    const { stepDuration } = boardMove;
    const steps = boardMove.path.length - 1;
    const animation = Animated.timing(moveProgress, {
      toValue: steps,
      duration: steps * stepDuration,
      easing: boardMove.kind === 'exit' ? Easing.inOut(Easing.quad) : Easing.linear,
      useNativeDriver: true,
    });
    const land = (reduceMotion: boolean) => {
      if (cancelled) return;
      setBoardMove(null);
      if (!reduceMotion) setImpactCoord(boardMove.path[steps]);
      if (boardMove.landing === 'safe') feedback.playSfx('peg_safe_tile');
      if (boardMove.landing === 'finish' || boardMove.landing === 'victory') {
        feedback.playSfx('peg_home_finish');
        feedback.triggerHaptic('success');
      }
      if (boardMove.landing === 'victory') feedback.playTransition('victory_fanfare');
    };
    const playLanding = (stepIndex: number) => {
      feedback.playSfx('peg_hop_step', { stepIndex });
      feedback.triggerHaptic('light');
    };
    const playReachedLanding = (progress: number) => {
      const reached = Math.min(steps, Math.floor(progress));
      if (cancelled || reached <= lastLanding) return;
      lastLanding = reached;
      playLanding(reached - 1);
    };
    const start = (reduceMotion: boolean) => {
      if (cancelled) return;
      if (reduceMotion) {
        playLanding(0);
        land(true);
        return;
      }
      // Whole steps are the frames where the pawn reaches the next square.
      progressListener = moveProgress.addListener(({ value }) => playReachedLanding(value));
      animation.start(({ finished }) => {
        if (!finished || cancelled) return;
        playReachedLanding(steps);
        land(false);
      });
    };
    AccessibilityInfo.isReduceMotionEnabled().then(start, () => start(false));

    return () => {
      cancelled = true;
      if (progressListener !== undefined) moveProgress.removeListener(progressListener);
      animation.stop();
    };
  }, [boardMove, moveProgress]);

  const presentDiceRoll = (roll: DiceRolledEvent, showSixBonus: boolean) => {
    if (diceTimer.current !== null) clearTimeout(diceTimer.current);
    setDicePresentation({ roll, isRolling: true, showSixBonus });
    diceTimer.current = setTimeout(() => {
      setLastDiceByPlayer((lastResults) => ({ ...lastResults, [roll.playerId]: roll.value }));
      setDicePresentation({ roll, isRolling: false, showSixBonus });
      diceTimer.current = setTimeout(() => {
        setDicePresentation(null);
        diceTimer.current = null;
      }, DICE_RESULT_HOLD_MS);
    }, DICE_TUMBLE_MS);
  };

  const showCaptureImpact = useCallback((captured: Extract<PawnFlight, { kind: 'capture' }>, reduceMotion: boolean) => {
    feedback.playSfx('capture_impact');
    feedback.triggerHaptic('heavy');
    if (!reduceMotion) {
      setImpactCoord([...captured.from]);
      setCaptureShakeTrigger((count) => count + 1);
    }
  }, []);

  const completeFlight = useCallback((flight: PawnFlight) => {
    if (flight.kind === 'release') {
      feedback.playSfx('prison_release');
      feedback.triggerHaptic('success');
    } else if (flight.baseDestination) {
      feedback.playSfx('capture_knockback');
    } else {
      feedback.playSfx('prison_lock');
      feedback.triggerHaptic('medium');
    }
    setPawnFlights((current) => current[0] === flight ? current.slice(1) : current);
  }, []);

  const triggerGameEventsFeedback = (events: GameEvent[], nextMatch: Match) => {
    const durationScale = PAWN_DURATION_SCALE[pawnSpeed];
    let notice: string | null = null;
    const flights: PawnFlight[] = [];
    for (const ev of events) {
      if (ev.type === 'DICE_ROLLED') {
        const sixEarnedReroll = nextMatch.rules.rulesetId === 'AFRICAN'
          ? events.some((event) => event.type === 'EXTRA_ROLL_GRANTED' && event.reason === 'SIX')
          : nextMatch.status === 'SELECT_PAWN' && nextMatch.rules.extraRollOnSix;
        presentDiceRoll(ev, sixEarnedReroll);
        if (ev.cancelledByThirdSix) {
          feedback.playTransition('tension_sixes');
          feedback.triggerHaptic('heavy');
          notice = nextMatch.rules.rulesetId === 'AFRICAN' ? t.africanThirdSixCancelled : t.thirdSixCancelled;
        } else {
          feedback.triggerHaptic('selection');
        }
      }
      if (ev.type === 'PAWN_MOVED' || ev.type === 'PAWN_EXITED' || ev.type === 'PAWN_RELEASED') {
        const owner = nextMatch.players.find((player) =>
          player.pawns.some((pawn) => pawn.id === ev.pawnId)
        );
        if (!owner) continue;
        const pawn = owner.pawns.find((candidate) => candidate.id === ev.pawnId)!;
        const base = getPawnBaseCoordinate(owner, pawn);
        if (ev.type === 'PAWN_RELEASED') {
          flights.push({
            kind: 'release',
            pawnId: ev.pawnId,
            color: pawn.color,
            fromCampId: ev.fromCampPlayerId,
            baseDestination: base,
            durationScale,
          });
        } else {
          const path = ev.type === 'PAWN_EXITED'
            ? [base, MAIN_TRACK_COORDS[ev.boardIndex]]
            : Array.from({ length: ev.toProgress - ev.fromProgress + 1 }, (_, step) =>
                getPawnPathCoordinate(pawn.color, ev.fromProgress + step)
              );
          const landingIndex = getBoardIndex(pawn.color, pawn.progress);
          const finished = events.some((event) => event.type === 'PAWN_FINISHED' && event.pawnId === pawn.id);
          const landing = finished
            ? nextMatch.status === 'GAME_OVER' ? 'victory' : 'finish'
            : landingIndex !== null && nextMatch.rules.safeSquaresEnabled && STAR_SQUARE_INDICES.has(landingIndex)
            ? 'safe'
            : undefined;
          moveProgress.setValue(0);
          setBoardMove({
            pawnId: pawn.id,
            color: pawn.color,
            kind: ev.type === 'PAWN_EXITED' ? 'exit' : 'move',
            stepDuration: (ev.type === 'PAWN_EXITED' ? 320 : 130) * durationScale,
            path,
            progress: moveProgress,
            landing,
          });
        }
      }
      if (ev.type === 'PAWN_CAPTURED') {
        const pawns = nextMatch.players.flatMap((player) => player.pawns);
        const attacker = pawns.find((pawn) => pawn.id === ev.captorPawnId);
        const captured = pawns.find((pawn) => pawn.id === ev.capturedPawnId);
        const owner = nextMatch.players.find((player) => player.id === captured?.ownerId);
        if (attacker && captured && owner) {
          const boardIndex = getBoardIndex(attacker.color, attacker.progress);
          if (boardIndex !== null) {
            flights.push({
              kind: 'capture',
              pawnId: ev.capturedPawnId,
              color: captured.color,
              from: MAIN_TRACK_COORDS[boardIndex],
              baseDestination: ev.outcome === 'BASE' ? getPawnBaseCoordinate(owner, captured) : null,
              durationScale,
            });
          }
        }
      }
      if (ev.type === 'PAWN_FINISHED' && !events.some((event) => event.type === 'PAWN_MOVED' && event.pawnId === ev.pawnId)) {
        feedback.playSfx('peg_home_finish');
        feedback.triggerHaptic('success');
      }
      if (ev.type === 'TURN_CANCELLED') {
        notice = t.turnCancelled;
      }
      if (ev.type === 'TURN_ENDED') {
        setPendingTurnChange(true);
      }
      if (ev.type === 'MATCH_WON' && !events.some((event) => event.type === 'PAWN_FINISHED')) {
        feedback.playTransition('victory_fanfare');
        feedback.triggerHaptic('success');
      }
    }

    if (flights.length > 0) setPawnFlights(flights);
    setStatusMessage(notice);
  };

  // Present server-confirmed updates in order, even if a spectator receives
  // the next turn while the previous animation is still playing.
  useEffect(() => {
    const transport = hostServer ?? peerClient;
    return transport?.onMessage((msg) => {
      if (msg.type === 'MATCH_STATE' || msg.type === 'PLAYER_FORFEITED') {
        const update = {
          match: msg.match,
          events: msg.type === 'MATCH_STATE' ? msg.events : [],
        };
        setPendingMatchUpdates((pending) => [...pending, update]);
      } else if (msg.type === 'ACTION_REJECTED' && msg.targetPlayerId === localPlayerId) {
        setStatusMessage(msg.reason);
      }
    });
  }, [hostServer, peerClient, localPlayerId]);

  useEffect(() => {
    if (isMovingPawn || isPresentingDice || pendingMatchUpdates.length === 0) return;
    const [update] = pendingMatchUpdates;
    setPendingMatchUpdates((pending) => pending.slice(1));
    setMatch({ ...update.match });
    triggerGameEventsFeedback(update.events, update.match);
  }, [pendingMatchUpdates, isMovingPawn, isPresentingDice]);

  const latestMatch = pendingMatchUpdates.at(-1)?.match ?? match;
  useEffect(() => {
    if (latestMatch.playMode === 'SINGLE_DEVICE') {
      if (latestMatch.status === 'GAME_OVER') {
        clearSavedSingleDeviceMatch();
      } else {
        saveSingleDeviceMatch(latestMatch);
      }
    }
  }, [latestMatch]);

  // Per-turn countdown timer
  useEffect(() => {
    const deadline = match.turnDeadlineMs;
    if (!deadline || match.status === 'GAME_OVER') {
      setRemainingSeconds(null);
      return;
    }
    if (isUpdatingMatch) return;
    const interval = setInterval(() => {
      const diffSec = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      );
      setRemainingSeconds(diffSec);
      if (diffSec <= 0) {
        clearInterval(interval);
        if (match.playMode === 'SINGLE_DEVICE') {
          const res = handleTurnTimeout(match);
          setMatch(res.match);
          triggerGameEventsFeedback(res.events, res.match);
        } else if (hostServer) {
          hostServer.triggerTurnTimeout(deadline);
        }
      }
    }, 350);
    return () => clearInterval(interval);
  }, [match.turnDeadlineMs, match.status, match.turnNumber, match.diceValue, pawnSpeed, isUpdatingMatch]);

  const enqueueLocalRoll = (playerId: string) => {
    const updates = rollWithForcedMove(match, playerId);
    setPendingMatchUpdates((pending) => [...pending, ...updates]);
  };

  // AI turn automation in Single-Device mode
  useEffect(() => {
    if (
      match.playMode !== 'SINGLE_DEVICE' ||
      match.status === 'GAME_OVER' ||
      isMovingPawn ||
      isPresentingDice ||
      isUpdatingMatch
    ) {
      return;
    }
    const activePl = match.players[match.currentPlayerIndex];
    if (!activePl || activePl.type === 'HUMAN') return;

    const timer = setTimeout(() => {
      if (match.status === 'ROLL_DICE') {
        enqueueLocalRoll(activePl.id);
      } else if (match.status === 'SELECT_PAWN') {
        const actions = getLegalActions(match);
        if (actions.length > 0) {
          const chosen = chooseAIAction(match, actions, activePl.type as any);
          submitPawnAction(chosen, activePl.id);
        }
      }
    }, 520);

    return () => clearTimeout(timer);
  }, [match, isMovingPawn, isPresentingDice, isUpdatingMatch, pawnSpeed]);

  const submitPawnAction = (action: TurnAction, playerId: string) => {
    if (match.playMode === 'LAN') {
      const now = Date.now();
      if (now - lastLanActionIntentAt.current < 500) return;
      lastLanActionIntentAt.current = now;
      if (hostServer && localPlayerId === 'player_host') {
        hostServer.handleClientMessage({
          type: 'ACTION_INTENT',
          roomCode: hostServer.getLobby().roomCode,
          playerId: 'player_host',
          action,
        });
      } else if (peerClient) {
        peerClient.sendActionIntent(action);
      }
    } else {
      const result = executeAction(match, playerId, action);
      setMatch(result.match);
      triggerGameEventsFeedback(result.events, result.match);
    }
  };

  const handleRollDice = () => {
    if (!canRoll || diceTimer.current !== null) return;
    setStatusMessage(null);

    if (match.playMode === 'LAN') {
      const now = Date.now();
      if (now - lastLanRollIntentAt.current < 500) return;
      lastLanRollIntentAt.current = now;
      if (hostServer && localPlayerId === 'player_host') {
        hostServer.handleClientMessage({
          type: 'ROLL_INTENT',
          roomCode: hostServer.getLobby().roomCode,
          playerId: 'player_host',
        });
      } else if (peerClient) {
        peerClient.sendRollIntent();
      }
      return;
    }

    enqueueLocalRoll(currentPlayer.id);
  };

  const handleSelectAction = (action: TurnAction) => {
    if (
      match.status !== 'SELECT_PAWN' ||
      isMovingPawn ||
      diceTimer.current !== null ||
      isUpdatingMatch ||
      !isLocalTurn
    ) {
      return;
    }
    setDisambiguationActions(null);
    submitPawnAction(action, currentPlayer.id);
  };

  const handleForfeit = () => {
    if (match.status === 'GAME_OVER') return;
    const targetId =
      match.playMode === 'LAN' && localPlayerId
        ? localPlayerId
        : currentPlayer.id;
    if (match.playMode === 'LAN') {
      if (hostServer && targetId === 'player_host') {
        hostServer.handleClientMessage({
          type: 'FORFEIT_INTENT',
          roomCode: hostServer.getLobby().roomCode,
          playerId: 'player_host',
        });
      } else if (peerClient) {
        peerClient.sendForfeitIntent();
      }
    } else {
      const result = forfeitPlayer(latestMatch, targetId);
      setPendingMatchUpdates((pending) => [...pending, { match: result.match, events: [] }]);
    }
  };

  const screenHeight = screenSize?.height ?? height;
  const compactHeight = !isTabletLandscape && screenHeight < 600;
  const headerHeight = compactHeight ? COMPACT_GAME_HEADER_HEIGHT : GAME_HEADER_HEIGHT;
  const contentWidth = (screenSize?.width ?? width) - 2 * SCREEN_PADDING;
  const contentHeight = screenHeight - headerHeight - SCREEN_PADDING;
  const estimatedPrisonHeight = compactHeight ? 49 : 54;
  const estimatedRailHeight = (compactHeight ? 76 : 86)
    + (match.rules.captureAction === 'IMPRISON_IN_CAMP' ? estimatedPrisonHeight : 0);
  const portraitControlsHeight = (portraitRailHeights.top ?? estimatedRailHeight)
    + (portraitRailHeights.bottom ?? estimatedRailHeight);
  const boardSize = Math.max(24, Math.floor(isTabletLandscape
    ? Math.min(contentHeight, contentWidth - 2 * (LANDSCAPE_SEAT_WIDTH + GAME_LAYOUT_GAP))
    : Math.min(contentWidth, contentHeight - portraitControlsHeight - 2 * GAME_LAYOUT_GAP)));
  const menuTheme = CONTROL_THEMES[appearance.controls];

  const [red, green, yellow, blue] = PLAYER_COLORS.map((color) =>
    match.players.find((player) => player.color === color)
  );
  const topPlayers = diagonalPairs ? [match.players[0]] : [red, green];
  const bottomPlayers = diagonalPairs ? [match.players[1]] : [blue, yellow];
  const leftPlayers = diagonalPairs ? topPlayers : [red, blue];
  const rightPlayers = diagonalPairs ? bottomPlayers : [green, yellow];
  const localActions = isLocalTurn ? legalActions : [];
  const measureScreen = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setScreenSize((previous) => previous?.width === layout.width && previous.height === layout.height
      ? previous
      : { width: layout.width, height: layout.height });
  };

  const measurePortraitRail = (rail: 'top' | 'bottom', event: LayoutChangeEvent) => {
    const height = Math.ceil(event.nativeEvent.layout.height);
    setPortraitRailHeights((heights) =>
      heights[rail] === height ? heights : { ...heights, [rail]: height }
    );
  };

  const renderSeat = (player: Match['players'][number], oppositeFacing = false) => {
    const isActive = (dicePresentation?.roll.playerId ?? currentPlayer?.id) === player.id;
    return (
      <PlayerSeat
        key={player.id}
        player={player}
        isActive={isActive}
        match={match}
        isRolling={isActive && dicePresentation?.isRolling === true}
        showSixBonus={isActive && dicePresentation?.showSixBonus === true}
        diceValue={dicePresentation?.roll.value ?? match.diceValue}
        previousDiceValue={lastDiceByPlayer[player.id]}
        canRoll={isActive && canRoll}
        onPassTurn={isActive && canPassTurn(match, localActions)
          ? () => handleSelectAction({ type: 'PASS_TURN' })
          : undefined}
        compactHeight={compactHeight}
        oppositeFacing={oppositeFacing}
        onRoll={handleRollDice}
        remainingSeconds={currentPlayer?.id === player.id ? remainingSeconds : null}
        legalActions={localActions}
        onSelectAction={handleSelectAction}
        flightSlot={pawnFlight && (pawnFlight.kind === 'release' || pawnFlight.baseDestination === null)
          ? {
              pawnId: pawnFlight.pawnId,
              slotRef: prisonSlotRef,
              departingCampId: pawnFlight.kind === 'release' ? pawnFlight.fromCampId : undefined,
            }
          : undefined}
        t={t}
      />
    );
  };

  const renderSeatRow = (players: Array<Match['players'][number] | undefined>, oppositeFacing = false) => (
    <View style={styles.seatRow}>
      {players.map((player, index) =>
        player ? renderSeat(player, oppositeFacing) : <View key={index} style={styles.emptySeat} />
      )}
    </View>
  );

  const formatActionLabel = (act: LegalAction) => {
    if (act.type === 'EXIT_BASE') {
      return `${t.actionExitBase} (${act.pawnId})`;
    }
    if (act.type === 'RELEASE_PRISONER') {
      return `${t.actionReleasePrisoner} (${act.pawnId})`;
    }
    return `${t.actionMovePawn} +${act.toProgress - act.fromProgress} (${act.pawnId})`;
  };

  const board = (
    <Animated.View
      style={[
        styles.boardWrapper,
        { opacity: boardOpacity, transform: [{ scale: boardScale }] },
      ]}
    >
      <LudoBoard
        match={match}
        boardSize={boardSize}
        legalActions={localActions}
        onSelectAction={handleSelectAction}
        onSelectMultipleActions={setDisambiguationActions}
        captureShakeTrigger={captureShakeTrigger}
        impactCoord={impactCoord}
        animatingPawn={boardMove}
        hiddenPawnId={pawnFlight?.pawnId}
        surfaceRef={boardSurfaceRef}
      />
    </Animated.View>
  );

  const statusBanner = statusMessage && (
    <View style={styles.floatingStatusBanner}>
      <Text style={styles.floatingStatusText} accessibilityLiveRegion="polite">
        {statusMessage}
      </Text>
    </View>
  );

  return (
    <TabletopBackdrop board={appearance.board}>
      <View ref={screenRef} collapsable={false} onLayout={measureScreen} style={styles.screen}>
        {isTabletLandscape ? (
          <View style={styles.landscapeRoot}>
            <View style={styles.landscapeSidebar}>
              {leftPlayers.map((player, index) => player ? (
                <View key={player.id} style={styles.seatRow}>{renderSeat(player)}</View>
              ) : isTwoPlayer && <View key={index} style={styles.emptySeat} />)}
            </View>
            {board}
            <View style={styles.landscapeSidebar}>
              {rightPlayers.map((player, index) => player ? (
                <View key={player.id} style={styles.seatRow}>{renderSeat(player)}</View>
              ) : isTwoPlayer && <View key={index} style={styles.emptySeat} />)}
            </View>
          </View>
        ) : (
          <View style={[styles.portraitRoot, { paddingTop: headerHeight }]}>
            <View style={[styles.portraitRail, faceToFace && styles.faceToFaceRail, diagonalPairs && styles.diagonalRail]} onLayout={(event) => measurePortraitRail('top', event)}>
              {renderSeatRow(topPlayers, faceToFace)}
            </View>
            {board}
            <View style={[styles.portraitRail, faceToFace && styles.faceToFaceRail, diagonalPairs && styles.diagonalRail]} onLayout={(event) => measurePortraitRail('bottom', event)}>
              {renderSeatRow(bottomPlayers)}
            </View>
          </View>
        )}

        {statusBanner && <View pointerEvents="none" style={styles.statusArea}>{statusBanner}</View>}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.settingsLabel}
          onPress={() => {
            feedback.playSfx('ui_card_toggle');
            setShowGameMenu(true);
          }}
          style={({ pressed }) => [
            styles.menuButton,
            compactHeight && styles.compactMenuButton,
            {
              backgroundColor: menuTheme.panel,
              borderColor: menuTheme.edge,
              borderRadius: menuTheme.radius,
            },
            pressed && styles.menuButtonPressed,
          ]}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24">
            {[5, 12, 19].map((x) => <Circle key={x} cx={x} cy={12} r={1.8} fill="#FFFFFF" />)}
          </Svg>
        </Pressable>

        {pawnFlight && (
          <PawnFlightAnimation
            key={pawnFlight.pawnId}
            flight={pawnFlight}
            boardRef={boardSurfaceRef}
            prisonSlotRef={prisonSlotRef}
            screenRef={screenRef}
            waitingForLanding={boardMove !== null}
            onImpact={showCaptureImpact}
            onComplete={completeFlight}
          />
        )}

        {/* Multi-Pawn Disambiguation Modal */}
        <Modal
          visible={Boolean(
            disambiguationActions && disambiguationActions.length > 1
          )}
          transparent
          animationType="fade"
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{t.choosePawnModalTitle}</Text>
              {disambiguationActions?.map((act, idx) => (
                <Pressable
                  key={`${act.type}_${act.pawnId}_${idx}`}
                  onPress={() => handleSelectAction(act)}
                  style={styles.modalActionBtn}
                >
                  <Text style={styles.modalActionText}>
                    {formatActionLabel(act)}
                  </Text>
                </Pressable>
              ))}
              <TactileButton
                label={t.back}
                variant="walnut"
                compact
                onPress={() => setDisambiguationActions(null)}
              />
            </View>
          </View>
        </Modal>

        {/* In-Game Options Menu Modal (Settings, Forfeit) */}
        <Modal
          visible={showGameMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowGameMenu(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, styles.scrollableMenu]}>
              <Text style={[styles.modalTitle, styles.menuTitle]}>Game Menu</Text>
              <ScrollView
                style={styles.menuScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.menuContent}
              >
                <View style={styles.rulesetBadge}>
                  <Text style={styles.rulesetBadgeText}>
                    {getRulesetLabel(t, match.rules.rulesetId)}
                  </Text>
                </View>

                <PawnSettings t={t} />

                <TactileButton
                  label={t.forfeitBtn}
                  variant="crimson"
                  onPress={() => {
                    setShowGameMenu(false);
                    handleForfeit();
                  }}
                />

                <TactileButton
                  label={t.returnHome}
                  variant="walnut"
                  onPress={() => {
                    setShowGameMenu(false);
                    onExitToHome();
                  }}
                />
              </ScrollView>
              <View style={styles.menuFooter}>
                <TactileButton
                  label="Resume"
                  variant="brass"
                  compact
                  onPress={() => setShowGameMenu(false)}
                />
              </View>
            </View>
          </View>
        </Modal>

        {/* Victory Modal */}
        <Modal
          visible={match.status === 'GAME_OVER' && !isMovingPawn}
          transparent
          animationType="fade"
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.victoryTitle}>{t.victoryTitle}</Text>
              {match.rankings.map((winnerId, rankIdx) => {
                const pl = match.players.find((p) => p.id === winnerId);
                if (!pl) return null;
                const pal = PLAYER_PALETTES[pl.color];
                return (
                  <View
                    key={winnerId}
                    style={[styles.winnerRow, { borderColor: pal.primary }]}
                  >
                    <Text style={[styles.winnerText, { color: pal.dark }]}>
                      #{rankIdx + 1} {pal.symbol} {pl.name}{' '}
                      {rankIdx === 0 ? t.winnerAnnouncement : ''}
                    </Text>
                  </View>
                );
              })}
              <TactileButton
                label={t.returnHome}
                variant="brass"
                onPress={onExitToHome}
                style={{ marginTop: 6 }}
              />
            </View>
          </View>
        </Modal>
      </View>
    </TabletopBackdrop>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
  },
  portraitRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: SCREEN_PADDING,
    gap: GAME_LAYOUT_GAP,
  },
  menuButton: {
    position: 'absolute',
    top: 8,
    right: 12,
    width: 44,
    height: 44,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  menuButtonPressed: { opacity: 0.78 },
  compactMenuButton: { top: 2 },
  portraitRail: {
    alignSelf: 'stretch',
  },
  faceToFaceRail: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  diagonalRail: { width: '100%', maxWidth: 250, alignSelf: 'center' },
  landscapeRoot: {
    flex: 1,
    flexDirection: 'row',
    padding: SCREEN_PADDING,
    paddingTop: GAME_HEADER_HEIGHT,
    gap: GAME_LAYOUT_GAP,
    alignItems: 'center',
  },
  landscapeSidebar: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    justifyContent: 'center',
    gap: GAME_LAYOUT_GAP,
  },
  rulesetBadge: {
    backgroundColor: '#162C6E',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#3B82F6',
    alignSelf: 'center',
  },
  rulesetBadgeText: {
    color: '#FFE082',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  seatRow: {
    flexDirection: 'row',
    gap: 8,
  },
  emptySeat: { flex: 1 },
  statusArea: { position: 'absolute', top: 12, left: SCREEN_PADDING, right: 64 },
  floatingStatusBanner: {
    alignSelf: 'center',
    maxWidth: '100%',
    backgroundColor: 'rgba(18, 37, 87, 0.88)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  floatingStatusText: {
    color: '#E0E7FF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  boardWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#162C6E',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderBottomWidth: 5,
    borderBottomColor: '#0E1D4A',
    padding: 20,
    width: '100%',
    maxWidth: 400,
    gap: 12,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 4,
  },
  scrollableMenu: {
    flexGrow: 0,
    maxHeight: '100%',
    padding: 0,
    gap: 0,
  },
  menuTitle: { marginTop: 16 },
  menuScroll: { flexGrow: 0, flexShrink: 1 },
  menuFooter: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  menuContent: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  modalActionBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  modalActionText: {
    color: '#1E293B',
    fontSize: 14,
    fontWeight: '800',
  },
  victoryTitle: {
    color: '#FFD54F',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  winnerRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    padding: 12,
  },
  winnerText: {
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
});
