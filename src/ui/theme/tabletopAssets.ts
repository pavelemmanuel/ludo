import type { ImageSourcePropType } from 'react-native';
import type { PlayerColor } from '../../engine/types';
import type { BoardStyle, ControlStyle, PawnStyle } from './appearance';

export const TABLETOP_BACKDROPS: Partial<Record<BoardStyle, ImageSourcePropType>> = {
  coast: require('../../../assets/tabletop/coast-backdrop.jpg'),
  court: require('../../../assets/tabletop/court-backdrop.jpg'),
  arcade: require('../../../assets/tabletop/arcade-backdrop.jpg'),
  garden: require('../../../assets/tabletop/garden-backdrop.jpg'),
  candy: require('../../../assets/tabletop/candy-backdrop.jpg'),
};

export const COAST_ISLAND = require('../../../assets/tabletop/coast-island.png');
export const COAST_SLATE = require('../../../assets/tabletop/coast-slate.jpg');
export const COURT_INLAY = require('../../../assets/tabletop/court-inlay.png');

export const BOARD_BASE_ARTWORK: Partial<Record<BoardStyle, ImageSourcePropType>> = {
  coast: COAST_ISLAND,
  court: COURT_INLAY,
  garden: require('../../../assets/tabletop/garden-turf.png'),
  candy: require('../../../assets/tabletop/candy-icing.png'),
};

export const PLAYER_CONTROL_ARTWORK: Record<ControlStyle, ImageSourcePropType> = {
  classic: require('../../../assets/tabletop/classic-player-control.png'),
  harbor: require('../../../assets/tabletop/harbor-player-control.png'),
  crest: require('../../../assets/tabletop/crest-player-control.png'),
  console: require('../../../assets/tabletop/console-player-control.png'),
  meadow: require('../../../assets/tabletop/meadow-player-control.png'),
  sugar: require('../../../assets/tabletop/sugar-player-control.png'),
};

export const PAWN_SPRITES: Partial<Record<PawnStyle, Record<PlayerColor, ImageSourcePropType>>> = {
  sailor: {
    RED: require('../../../assets/tabletop/sailor-red.png'),
    GREEN: require('../../../assets/tabletop/sailor-green.png'),
    YELLOW: require('../../../assets/tabletop/sailor-yellow.png'),
    BLUE: require('../../../assets/tabletop/sailor-blue.png'),
  },
  royal: {
    RED: require('../../../assets/tabletop/royal-red.png'),
    GREEN: require('../../../assets/tabletop/royal-green.png'),
    YELLOW: require('../../../assets/tabletop/royal-yellow.png'),
    BLUE: require('../../../assets/tabletop/royal-blue.png'),
  },
  pin: {
    RED: require('../../../assets/tabletop/pin-red.png'),
    GREEN: require('../../../assets/tabletop/pin-green.png'),
    YELLOW: require('../../../assets/tabletop/pin-yellow.png'),
    BLUE: require('../../../assets/tabletop/pin-blue.png'),
  },
  sprout: {
    RED: require('../../../assets/tabletop/sprout-red.png'),
    GREEN: require('../../../assets/tabletop/sprout-green.png'),
    YELLOW: require('../../../assets/tabletop/sprout-yellow.png'),
    BLUE: require('../../../assets/tabletop/sprout-blue.png'),
  },
  jelly: {
    RED: require('../../../assets/tabletop/jelly-red.png'),
    GREEN: require('../../../assets/tabletop/jelly-green.png'),
    YELLOW: require('../../../assets/tabletop/jelly-yellow.png'),
    BLUE: require('../../../assets/tabletop/jelly-blue.png'),
  },
};

// Match the board placement and the endpoints of pawn flights.
export function getBoardPawnMetrics(cellSize: number, style: PawnStyle) {
  const isSprite = PAWN_SPRITES[style] !== undefined;
  return {
    size: Math.max(1, Math.min(18, Math.floor(cellSize)), Math.round(cellSize * (isSprite ? 1.04 : 0.82))),
    anchor: isSprite ? 0.76 : 0.5,
  };
}
