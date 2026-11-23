import { PlayerColor } from '../../engine/types';
import { PLAYER_PALETTES, THEME } from './tokens';

export const BOARD_STYLES = ['classic', 'coast', 'court', 'arcade', 'garden', 'candy'] as const;
export const CONTROL_STYLES = ['classic', 'harbor', 'crest', 'console', 'meadow', 'sugar'] as const;
export const PAWN_STYLES = ['sculpted', 'original', 'sailor', 'royal', 'pin', 'sprout', 'jelly'] as const;

export type BoardStyle = typeof BOARD_STYLES[number];
export type ControlStyle = typeof CONTROL_STYLES[number];
export type PawnStyle = typeof PAWN_STYLES[number];

export interface Appearance {
  board: BoardStyle;
  controls: ControlStyle;
  pawn: PawnStyle;
}

interface BoardTheme {
  backdrop: readonly [string, string, string];
  frame: string;
  rim: string;
  surface: string;
  track: string;
  alternateTrack: string;
  line: string;
  star: string;
  homeTray?: true;
  colors: Record<PlayerColor, string>;
  controls: ControlStyle;
  pawn: PawnStyle;
}

const classicColors = {
  RED: PLAYER_PALETTES.RED.primary,
  GREEN: PLAYER_PALETTES.GREEN.primary,
  YELLOW: PLAYER_PALETTES.YELLOW.primary,
  BLUE: PLAYER_PALETTES.BLUE.primary,
};

export const BOARD_THEMES: Record<BoardStyle, BoardTheme> = {
  classic: {
    backdrop: [THEME.spaceTop, THEME.spaceMid, THEME.spaceBottom],
    frame: '#FFFFFF', rim: '#EBF1FB', surface: '#FFFFFF',
    track: '#FFFFFF', alternateTrack: '#FFFFFF', line: '#334155', star: '#BA7400',
    colors: classicColors, controls: 'classic', pawn: 'sculpted',
  },
  coast: {
    backdrop: ['#236776', '#168B93', '#063B56'],
    frame: '#256E78', rim: '#74CFCD', surface: '#358E99',
    track: '#8CA1A4', alternateTrack: '#A3B1B0', line: '#3C565C', star: '#203E49',
    colors: { RED: '#F16057', GREEN: '#40BF80', YELLOW: '#FFD166', BLUE: '#45BFFF' },
    controls: 'harbor', pawn: 'sailor',
  },
  court: {
    backdrop: ['#594186', '#3A275F', '#201938'],
    frame: '#C19154', rim: '#FFE0A1', surface: '#F6E6C5',
    track: '#FFF0CB', alternateTrack: '#F9E6BE', line: '#AB8255', star: '#82540E',
    colors: { RED: '#BB3654', GREEN: '#34895C', YELLOW: '#E4A12F', BLUE: '#3674AC' },
    controls: 'crest', pawn: 'royal',
  },
  arcade: {
    backdrop: ['#184573', '#173962', '#0A203E'],
    frame: '#1A3350', rim: '#8EB2CD', surface: '#F3F7FB',
    track: '#F3F7FB', alternateTrack: '#E5EEF6', line: '#526A82', star: '#314B66',
    colors: { RED: '#F34445', GREEN: '#148456', YELLOW: '#F3CB34', BLUE: '#239CDC' },
    controls: 'console', pawn: 'pin',
  },
  garden: {
    backdrop: ['#2C93C2', '#165998', '#10447D'],
    frame: '#85C44D', rim: '#9AD867', surface: '#73AA46',
    track: '#FCFFF5', alternateTrack: '#EDF6E8', line: '#72925C', star: '#285D3C', homeTray: true,
    colors: { RED: '#F64F4C', GREEN: '#27C863', YELLOW: '#F6C835', BLUE: '#299AE5' },
    controls: 'meadow', pawn: 'sprout',
  },
  candy: {
    backdrop: ['#783720', '#61281E', '#401D18'],
    frame: '#E99F93', rim: '#FFD4C9', surface: '#FFEBDF',
    track: '#FFF9F4', alternateTrack: '#FFF1E9', line: '#B67D70', star: '#8D4334', homeTray: true,
    colors: { RED: '#EF3C4E', GREEN: '#20BE68', YELLOW: '#F9CA24', BLUE: '#3F99E7' },
    controls: 'sugar', pawn: 'jelly',
  },
};

export function appearanceForBoard(board: BoardStyle): Appearance {
  const { controls, pawn } = BOARD_THEMES[board];
  return { board, controls, pawn };
}

export function parseAppearance(raw: string): Appearance | null {
  try {
    const value: Partial<Appearance> | null = JSON.parse(raw);
    if (value?.board && BOARD_STYLES.includes(value.board)) {
      const preset = appearanceForBoard(value.board);
      return {
        ...preset,
        controls: value.controls && CONTROL_STYLES.includes(value.controls) ? value.controls : preset.controls,
        pawn: value.pawn && PAWN_STYLES.includes(value.pawn) ? value.pawn : preset.pawn,
      };
    }
  } catch {
    // Ignore settings that can no longer be read.
  }
  return null;
}

export const CONTROL_THEMES = {
  classic: {
    panel: '#173057', edge: '#5980B0', socket: '#0C1C36', radius: 11,
    identity: '#234677', ink: '#F2F7FF', mutedInk: '#AEC7EC', diceRadius: 10,
    prison: { panel: '#112640', edge: '#41658D', cell: '#0A1C32', radius: 7, shape: 'ring' },
  },
  harbor: {
    panel: '#164B60', edge: '#6CA9AD', socket: '#092B3C', radius: 9,
    identity: '#113647', ink: '#F2FCF8', mutedInk: '#A8DAD7', diceRadius: 6,
    prison: { panel: '#1C4A54', edge: '#5F928F', cell: '#102F3B', radius: 6, shape: 'porthole' },
  },
  crest: {
    panel: '#482547', edge: '#C49B59', socket: '#26162F', radius: 14,
    identity: '#542E54', ink: '#FFF0CB', mutedInk: '#E5C58F', diceRadius: 11,
    prison: { panel: '#2C1838', edge: '#A37B52', cell: '#170E24', radius: 13, shape: 'arch' },
  },
  console: {
    panel: '#192E50', edge: '#80A3D2', socket: '#09172C', radius: 6,
    identity: '#10213B', ink: '#F0F7FF', mutedInk: '#A6CAF4', diceRadius: 4,
    prison: { panel: '#101F37', edge: '#567AA5', cell: '#091429', radius: 4, shape: 'grid' },
  },
  meadow: {
    panel: '#205A48', edge: '#94CE65', socket: '#15392D', radius: 12,
    identity: '#1C4934', ink: '#F8FFF1', mutedInk: '#CCEDB9', diceRadius: 9,
    prison: { panel: '#234B36', edge: '#7EAA59', cell: '#133426', radius: 9, shape: 'hedge' },
  },
  sugar: {
    panel: '#7C374A', edge: '#F3AAAC', socket: '#482533', radius: 15,
    identity: '#623044', ink: '#FFF3EE', mutedInk: '#FFD5D0', diceRadius: 12,
    prison: { panel: '#693446', edge: '#CE8290', cell: '#482734', radius: 11, shape: 'cup' },
  },
} as const;
