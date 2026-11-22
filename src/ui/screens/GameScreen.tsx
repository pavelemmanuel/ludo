import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { chooseAIAction } from '../../engine/ai';
import { getLegalActions } from '../../engine/moves';
import {
  BASE_SLOT_COORDS,
  COLOR_START_OFFSETS,
  getBoardIndex,
  getPawnPathCoordinate,
  MAIN_TRACK_COORDS,
  STAR_SQUARE_INDICES,
} from '../../engine/rulesets';
import {
  executeAction,
  forfeitPlayer,
  handleTurnTimeout,
  rollDice,
} from '../../engine/turn';
import { GameEvent, LegalAction, Match } from '../../engine/types';
import { Translations } from '../../i18n/translations';
import { HostServer } from '../../lan/hostServer';
import { PeerClient } from '../../lan/peerClient';
import {
  clearSavedSingleDeviceMatch,
  saveSingleDeviceMatch,
} from '../../storage/matchStorage';
import { LudoBoard } from '../components/LudoBoard';
import { LudoHeader } from '../components/LudoHeader';
import { PlayerSeat } from '../components/PlayerSeat';
import { TabletopBackdrop } from '../components/TabletopBackdrop';
import { TactileButton } from '../components/TactileButton';
import { feedback } from '../feedback/feedback';
import { getLayoutMode, PLAYER_PALETTES } from '../theme/tokens';

interface GameScreenProps {
  initialMatch: Match;
  localPlayerId?: string;
  hostServer?: HostServer;
  peerClient?: PeerClient;
  t: Translations;
  onExitToHome: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  initialMatch,
  localPlayerId,
  hostServer,
  peerClient,
  t,
  onExitToHome,
}) => {
  const { width, height } = useWindowDimensions();
  const layoutMode = getLayoutMode(width, height);
  const isTabletLandscape = layoutMode === 'tablet-landscape' && width >= 564;

  const [match, setMatch] = useState<Match>(initialMatch);
  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [disambiguationActions, setDisambiguationActions] = useState<
    LegalAction[] | null
  >(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [captureShakeTrigger, setCaptureShakeTrigger] = useState(0);
  const [impactCoord, setImpactCoord] = useState<[number, number] | null>(null);
  const [showGameMenu, setShowGameMenu] = useState(false);
  const [animatingPawn, setAnimatingPawn] = useState<{
    pawnId: string;
    color: any;
    row: number;
    col: number;
    hopY?: Animated.Value;
  } | null>(null);
  const hopAnim = useRef(new Animated.Value(0)).current;

  const animLockRef = useRef(false);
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
  const legalActions =
    match.status === 'SELECT_PAWN' && !isAnimating
      ? getLegalActions(match)
      : [];

  const isLocalTurn =
    match.playMode === 'SINGLE_DEVICE'
      ? currentPlayer?.type === 'HUMAN'
      : localPlayerId === currentPlayer?.id;

  const canRoll =
    match.status === 'ROLL_DICE' &&
    !isAnimating &&
    !animLockRef.current &&
    isLocalTurn;

  const triggerGameEventsFeedback = (events: GameEvent[], nextMatch: Match) => {
    let notice: string | null = null;
    for (const ev of events) {
      if (ev.type === 'DICE_ROLLED') {
        if (ev.cancelledByThirdSix) {
          feedback.playTransition('tension_sixes');
          feedback.triggerHaptic('heavy');
          notice = t.thirdSixCancelled;
        } else {
          feedback.triggerHaptic('selection');
        }
      }
      if (ev.type === 'PAWN_MOVED') {
        const owner = nextMatch.players.find((p) =>
          p.pawns.some((pw) => pw.id === ev.pawnId)
        );
        const movedPawn = owner?.pawns.find((pw) => pw.id === ev.pawnId);
        if (owner && movedPawn) {
          if (movedPawn.state === 'TRACK') {
            const bIdx = getBoardIndex(owner.color, ev.toProgress);
            if (bIdx !== null) {
              setImpactCoord(MAIN_TRACK_COORDS[bIdx]);
              if (
                nextMatch.rules.safeSquaresEnabled &&
                STAR_SQUARE_INDICES.has(bIdx)
              ) {
                setTimeout(() => feedback.playSfx('peg_safe_tile'), 160);
              }
            }
          } else if (movedPawn.state === 'HOME_PATH') {
            setImpactCoord(getPawnPathCoordinate(owner.color, ev.toProgress));
          }
        }
      }
      if (ev.type === 'PAWN_FINISHED') {
        feedback.playSfx('peg_home_finish');
        feedback.triggerHaptic('success');
      }
      if (ev.type === 'PAWN_CAPTURED') {
        setTimeout(() => {
          feedback.playSfx('capture_impact');
          feedback.triggerHaptic('heavy');
          setCaptureShakeTrigger((c) => c + 1);
          if (ev.outcome === 'PRISON') {
            setTimeout(() => {
              feedback.playSfx('prison_lock');
              feedback.triggerHaptic('medium');
            }, 130);
          } else {
            setTimeout(() => feedback.playSfx('capture_knockback'), 100);
          }
        }, 120);
      }
      if (ev.type === 'PAWN_RELEASED') {
        feedback.playSfx('prison_release');
        feedback.triggerHaptic('success');
      }
      if (ev.type === 'TURN_ENDED') {
        feedback.playTransition('turn_change');
        feedback.triggerHaptic('selection');
      }
      if (ev.type === 'MATCH_WON') {
        feedback.playTransition('victory_fanfare');
        feedback.triggerHaptic('success');
      }
    }

    setStatusMessage(notice);
  };

  // Subscribe to LAN updates if in LAN mode
  useEffect(() => {
    if (hostServer) {
      const unsub = hostServer.onMessage((msg) => {
        if (msg.type === 'MATCH_STATE') {
          setMatch({ ...msg.match });
          triggerGameEventsFeedback(msg.events, msg.match);
        } else if (msg.type === 'PLAYER_FORFEITED') {
          setMatch({ ...msg.match });
        }
      });
      return unsub;
    }
    if (peerClient) {
      const unsub = peerClient.onMessage((msg) => {
        if (msg.type === 'MATCH_STATE') {
          setMatch({ ...msg.match });
          triggerGameEventsFeedback(msg.events, msg.match);
        } else if (msg.type === 'PLAYER_FORFEITED') {
          setMatch({ ...msg.match });
        } else if (msg.type === 'ACTION_REJECTED') {
          setStatusMessage(msg.reason);
        }
      });
      return unsub;
    }
    return undefined;
  }, [hostServer, peerClient]);

  // Auto-save Single-Device matches
  useEffect(() => {
    if (match.playMode === 'SINGLE_DEVICE') {
      if (match.status === 'GAME_OVER') {
        clearSavedSingleDeviceMatch();
      } else {
        saveSingleDeviceMatch(match);
      }
    }
  }, [match]);

  // Per-turn countdown timer
  useEffect(() => {
    if (!match.turnDeadlineMs || match.status === 'GAME_OVER') {
      setRemainingSeconds(null);
      return;
    }
    const interval = setInterval(() => {
      const diffSec = Math.max(
        0,
        Math.ceil((match.turnDeadlineMs! - Date.now()) / 1000)
      );
      setRemainingSeconds(diffSec);
      if (diffSec <= 0) {
        clearInterval(interval);
        if (match.playMode === 'SINGLE_DEVICE') {
          const res = handleTurnTimeout(match);
          setMatch(res.match);
          triggerGameEventsFeedback(res.events, res.match);
        } else if (hostServer) {
          hostServer.triggerTurnTimeout();
        }
      }
    }, 350);
    return () => clearInterval(interval);
  }, [match.turnDeadlineMs, match.status, match.turnNumber, match.diceValue]);

  // AI turn automation in Single-Device mode
  useEffect(() => {
    if (
      match.playMode !== 'SINGLE_DEVICE' ||
      match.status === 'GAME_OVER' ||
      isAnimating
    ) {
      return;
    }
    const activePl = match.players[match.currentPlayerIndex];
    if (!activePl || activePl.type === 'HUMAN') return;

    const timer = setTimeout(() => {
      if (match.status === 'ROLL_DICE') {
        const res = rollDice(match, activePl.id);
        setMatch(res.match);
        triggerGameEventsFeedback(res.events, res.match);
      } else if (match.status === 'SELECT_PAWN') {
        const actions = getLegalActions(match);
        if (actions.length > 0) {
          const chosen = chooseAIAction(match, actions, activePl.type as any);
          animateAndExecuteAction(chosen, activePl.id);
        }
      }
    }, 520);

    return () => clearTimeout(timer);
  }, [match, isAnimating]);

  const animateAndExecuteAction = async (action: LegalAction, playerId: string) => {
    if (animLockRef.current) return;
    animLockRef.current = true;
    setIsAnimating(true);

    const owner = match.players.find((p) =>
      p.pawns.some((pw) => pw.id === action.pawnId)
    );
    const pawn = owner?.pawns.find((pw) => pw.id === action.pawnId);

    const pathCoords: [number, number][] = [];

    if (owner && pawn) {
      if (action.type === 'MOVE_PAWN') {
        for (let p = action.fromProgress + 1; p <= action.toProgress; p++) {
          pathCoords.push(getPawnPathCoordinate(owner.color, p));
        }
      } else if (action.type === 'EXIT_BASE') {
        const startIdx = COLOR_START_OFFSETS[owner.color];
        pathCoords.push(MAIN_TRACK_COORDS[startIdx]);
      } else {
        pathCoords.push(BASE_SLOT_COORDS[owner.color][owner.pawns.indexOf(pawn)]);
      }
    }

    try {
      if (owner && pawn && pathCoords.length > 0) {
        for (let step = 0; step < pathCoords.length; step++) {
          const [row, col] = pathCoords[step];
          setAnimatingPawn({
            pawnId: pawn.id,
            color: owner.color,
            row,
            col,
            hopY: hopAnim,
          });

          if (action.type === 'EXIT_BASE') {
            feedback.playSfx('peg_yard_launch');
          } else {
            feedback.playSfx('peg_hop_step', { stepIndex: step });
          }
          feedback.triggerHaptic('light');

          hopAnim.setValue(0);
          await new Promise<void>((resolve) => {
            Animated.sequence([
              Animated.timing(hopAnim, {
                toValue: -14,
                duration: 65,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              }),
              Animated.timing(hopAnim, {
                toValue: 0,
                duration: 65,
                easing: Easing.in(Easing.quad),
                useNativeDriver: true,
              }),
            ]).start(() => resolve());
          });
        }

        const destCoord = pathCoords[pathCoords.length - 1];
        if (destCoord) {
          setImpactCoord(destCoord);
        }
      }

      setAnimatingPawn(null);

      if (match.playMode === 'LAN') {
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
        const res = executeAction(match, playerId, action);
        setMatch(res.match);
        triggerGameEventsFeedback(res.events, res.match);
      }
    } finally {
      setAnimatingPawn(null);
      animLockRef.current = false;
      setIsAnimating(false);
    }
  };

  const handleRollDice = () => {
    if (!canRoll || animLockRef.current) return;
    animLockRef.current = true;
    setIsAnimating(true);
    setIsRollingAnim(true);
    setStatusMessage(null);

    setTimeout(() => {
      try {
        if (match.playMode === 'LAN') {
          if (hostServer && localPlayerId === 'player_host') {
            hostServer.handleClientMessage({
              type: 'ROLL_INTENT',
              roomCode: hostServer.getLobby().roomCode,
              playerId: 'player_host',
            });
          } else if (peerClient) {
            peerClient.sendRollIntent();
          }
        } else {
          const res = rollDice(match, currentPlayer.id);
          setMatch(res.match);
          if (
            res.legalActions.length === 0 &&
            !res.events.some(
              (e) => e.type === 'DICE_ROLLED' && e.cancelledByThirdSix
            )
          ) {
            setStatusMessage(t.noLegalMove);
          } else {
            triggerGameEventsFeedback(res.events, res.match);
          }
        }
      } finally {
        animLockRef.current = false;
        setIsRollingAnim(false);
        setIsAnimating(false);
      }
    }, 360);
  };

  const handleSelectAction = (action: LegalAction) => {
    if (
      match.status !== 'SELECT_PAWN' ||
      isAnimating ||
      animLockRef.current ||
      !isLocalTurn
    ) {
      return;
    }
    setDisambiguationActions(null);
    animateAndExecuteAction(action, currentPlayer.id);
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
      const res = forfeitPlayer(match, targetId);
      setMatch(res.match);
    }
  };

  const boardSize = isTabletLandscape
    ? Math.max(236, Math.min(height - 110, width - 328, width * 0.55))
    : Math.max(236, Math.min(width - 24, height - 330));

  const topPlayers = match.players.slice(0, match.players.length === 2 ? 1 : 2);
  const bottomPlayers = match.players.slice(topPlayers.length);
  const localActions = isLocalTurn ? legalActions : [];

  const renderSeat = (player: Match['players'][number], align: 'left' | 'right') => {
    const isActive = currentPlayer?.id === player.id;
    return (
      <PlayerSeat
        key={player.id}
        player={player}
        isActive={isActive}
        match={match}
        isRolling={isActive && isRollingAnim}
        canRoll={isActive && canRoll}
        onRoll={handleRollDice}
        remainingSeconds={isActive ? remainingSeconds : null}
        legalActions={localActions}
        onSelectAction={handleSelectAction}
        animatingPawnId={animatingPawn?.pawnId}
        t={t}
        showEmoji={player.type === 'HUMAN'}
        align={align}
      />
    );
  };

  const seatRows = [
    <View key="top" style={styles.seatRow}>
      {topPlayers.map((player, index) => renderSeat(player, index === 0 ? 'left' : 'right'))}
    </View>,
    <View key="bottom" style={[styles.seatRow, match.players.length === 2 && styles.seatRowEnd]}>
      {bottomPlayers.map((player, index) =>
        renderSeat(player, match.players.length === 2 || index === 1 ? 'right' : 'left')
      )}
    </View>,
  ];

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
        animatingPawn={animatingPawn}
      />
    </Animated.View>
  );

  const statusBanner = statusMessage && (
    <View style={styles.floatingStatusBanner}>
      <Text style={styles.floatingStatusText} numberOfLines={1}>
        {statusMessage}
      </Text>
    </View>
  );

  return (
    <TabletopBackdrop>
      <View style={styles.screen}>
        <LudoHeader
          playerName={currentPlayer?.name || 'Player 340'}
          showBack={true}
          showSettings={true}
          onBack={onExitToHome}
          onSettings={() => {
            feedback.playSfx('ui_card_toggle');
            setShowGameMenu(true);
          }}
        />

        {isTabletLandscape ? (
          <View style={styles.landscapeRoot}>
            {board}
            <ScrollView
              style={styles.landscapeSidebar}
              contentContainerStyle={styles.landscapeSeats}
              showsVerticalScrollIndicator={false}
              contentInsetAdjustmentBehavior="automatic"
            >
              {seatRows}
              {statusBanner}
            </ScrollView>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.portraitRoot}
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
          >
            {seatRows[0]}
            {board}
            {seatRows[1]}
            {statusBanner}
          </ScrollView>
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
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Game Menu</Text>

              <View style={styles.rulesetBadge}>
                <Text style={styles.rulesetBadgeText}>
                  {match.rules.rulesetId === 'CUSTOM_PRISON'
                    ? 'PRISON & BARRIÈRES'
                    : 'STANDARD'}
                </Text>
              </View>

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

              <TactileButton
                label="Resume"
                variant="brass"
                compact
                onPress={() => setShowGameMenu(false)}
              />
            </View>
          </View>
        </Modal>

        {/* Victory Modal */}
        <Modal
          visible={match.status === 'GAME_OVER'}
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
  },
  portraitRoot: {
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingBottom: 10,
    justifyContent: 'space-between',
    gap: 6,
  },
  landscapeRoot: {
    flex: 1,
    flexDirection: 'row',
    padding: 14,
    gap: 16,
    alignItems: 'center',
  },
  landscapeSidebar: {
    flex: 1,
    alignSelf: 'stretch',
  },
  landscapeSeats: {
    gap: 8,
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 4,
  },
  seatRowEnd: {
    justifyContent: 'flex-end',
  },
  floatingStatusBanner: {
    alignSelf: 'center',
    backgroundColor: 'rgba(18, 37, 87, 0.88)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginVertical: 2,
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
