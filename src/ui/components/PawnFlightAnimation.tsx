import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import { PlayerColor } from '../../engine/types';
import { usePawnPreferences } from '../theme/PawnPreferencesProvider';
import { getBoardPawnMetrics } from '../theme/tabletopAssets';
import { PawnToken } from './PawnToken';

type BoardCoordinate = [number, number];
type ViewRef = React.RefObject<View | null>;

interface FlightPawn {
  pawnId: string;
  color: PlayerColor;
  durationScale: number;
}

export type PawnFlight = FlightPawn & (
  | { kind: 'capture'; from: BoardCoordinate; baseDestination: BoardCoordinate | null }
  | { kind: 'release'; fromCampId: string; baseDestination: BoardCoordinate }
);

interface Props {
  flight: PawnFlight;
  boardRef: ViewRef;
  prisonSlotRef: ViewRef;
  screenRef: ViewRef;
  waitingForLanding: boolean;
  onImpact: (capture: Extract<PawnFlight, { kind: 'capture' }>, reduceMotion: boolean) => void;
  onComplete: (flight: PawnFlight) => void;
}

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

function measure(ref: ViewRef): Promise<Bounds | null> {
  return new Promise((resolve) => {
    if (!ref.current) {
      resolve(null);
      return;
    }
    ref.current.measureInWindow((x, y, width, height) => {
      resolve(width > 0 && height > 0 ? { x, y, width, height } : null);
    });
  });
}

export function PawnFlightAnimation({
  flight,
  boardRef,
  prisonSlotRef,
  screenRef,
  waitingForLanding,
  onImpact,
  onComplete,
}: Props) {
  const { appearance: { pawn } } = usePawnPreferences();
  const motion = useRef(new Animated.Value(0)).current;
  const [position, setPosition] = useState<{
    x: number;
    y: number;
    size: number;
    dx: number;
    dy: number;
    startScale: number;
    endScale: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;
    let launchFrame: number | undefined;
    let impactPlayed = false;
    const finishWithoutFlight = () => {
      if (cancelled || waitingForLanding || impactPlayed) return;
      impactPlayed = true;
      if (flight.kind === 'capture') onImpact(flight, true);
      onComplete(flight);
    };

    // Wait for the board and newly occupied prison row to finish layout.
    const frame = requestAnimationFrame(async () => {
      const [screen, board, prison, reduceMotion] = await Promise.all([
        measure(screenRef),
        measure(boardRef),
        flight.kind === 'capture' && flight.baseDestination ? Promise.resolve(null) : measure(prisonSlotRef),
        AccessibilityInfo.isReduceMotionEnabled().catch(() => false),
      ]);
      if (cancelled || impactPlayed) return;
      clearTimeout(fallback);
      if (!screen || !board || reduceMotion) {
        finishWithoutFlight();
        return;
      }

      const cell = board.width / 15;
      const { size, anchor } = getBoardPawnMetrics(cell, pawn);
      const height = Math.round(size * 1.25);
      const centerOnBoard = ([row, col]: BoardCoordinate) => ({
        x: board.x + (col + 0.5) * cell,
        y: board.y + (row + 0.5) * cell + height * (0.5 - anchor),
      });
      const prisonCenter = prison && {
        x: prison.x + prison.width / 2,
        y: prison.y + prison.height / 2 - 1,
        size: Math.max(18, prison.width - 4),
      };
      const base = flight.baseDestination && { ...centerOnBoard(flight.baseDestination), size };
      const from = flight.kind === 'capture' ? { ...centerOnBoard(flight.from), size } : prisonCenter;
      const to = base ?? prisonCenter;
      if (!from || !to) {
        finishWithoutFlight();
        return;
      }

      setPosition({
        x: from.x - screen.x - size / 2,
        y: from.y - screen.y - height / 2,
        size,
        dx: to.x - from.x,
        dy: to.y - from.y,
        startScale: from.size / size,
        endScale: to.size / size,
      });
      if (waitingForLanding) return;

      launchFrame = requestAnimationFrame(() => {
        if (cancelled) return;
        impactPlayed = true;
        const travel = Animated.timing(motion, {
          toValue: 1,
          duration: 280 * flight.durationScale,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        });
        if (flight.kind === 'capture') {
          onImpact(flight, false);
          animation = Animated.sequence([
            Animated.timing(motion, {
              toValue: 0.28,
              duration: 105 * flight.durationScale,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            travel,
          ]);
        } else {
          animation = travel;
        }
        animation.start(({ finished }) => {
          if (!cancelled && finished) onComplete(flight);
        });
      });
    });
    const fallback = setTimeout(finishWithoutFlight, 160);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      if (launchFrame !== undefined) cancelAnimationFrame(launchFrame);
      clearTimeout(fallback);
      animation?.stop();
    };
  }, [boardRef, flight, motion, onComplete, onImpact, pawn, prisonSlotRef, screenRef, waitingForLanding]);

  if (!position) return null;
  const recoil = position.dx < 0 ? -6 : 6;
  const isCapture = flight.kind === 'capture';
  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
        zIndex: 40,
        transform: [
          { translateX: motion.interpolate({
            inputRange: isCapture ? [0, 0.14, 0.28, 1] : [0, 1],
            outputRange: isCapture ? [0, recoil * 0.5, recoil, position.dx] : [0, position.dx],
          }) },
          { translateY: motion.interpolate({
            inputRange: isCapture ? [0, 0.14, 0.28, 0.64, 1] : [0, 0.5, 1],
            outputRange: isCapture
              ? [0, 2, -6, position.dy / 2 - 18, position.dy]
              : [0, position.dy / 2 - 18, position.dy],
          }) },
          { scale: motion.interpolate({
            inputRange: isCapture ? [0, 0.14, 0.28, 1] : [0, 1],
            outputRange: isCapture
              ? [1, 0.86, 1.06, position.endScale]
              : [position.startScale, position.endScale],
          }) },
        ],
      }}
    >
      <PawnToken color={flight.color} size={position.size} />
    </Animated.View>
  );
}
