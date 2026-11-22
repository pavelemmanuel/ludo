import { PlayerColor } from '../../engine/types';

export type LayoutMode = 'phone-portrait' | 'tablet-portrait' | 'tablet-landscape';

export interface ColorPalette {
  primary: string;
  light: string;
  dark: string;
  softTint: string;
  glow: string;
  symbol: string; // Colorblind accessibility shape symbol
}

export const PLAYER_PALETTES: Record<PlayerColor, ColorPalette> = {
  RED: {
    primary: '#E53935',
    light: '#FF6B6B',
    dark: '#B71C1C',
    softTint: '#FFEBEE',
    glow: 'rgba(229, 57, 53, 0.45)',
    symbol: '▲',
  },
  GREEN: {
    primary: '#00C853',
    light: '#69F0AE',
    dark: '#007E33',
    softTint: '#E8F8F0',
    glow: 'rgba(0, 200, 83, 0.45)',
    symbol: '◆',
  },
  YELLOW: {
    primary: '#FFC400',
    light: '#FFE57F',
    dark: '#FF8F00',
    softTint: '#FFF8E1',
    glow: 'rgba(255, 196, 0, 0.45)',
    symbol: '★',
  },
  BLUE: {
    primary: '#0091EA',
    light: '#40C4FF',
    dark: '#01579B',
    softTint: '#E1F5FE',
    glow: 'rgba(0, 145, 234, 0.45)',
    symbol: '●',
  },
};

export const THEME = {
  // Celestial Starry Blue arcade surfaces
  feltTop: '#1C3F99',
  feltBottom: '#0E1B48',
  feltWell: '#142966',

  walnut: '#183478',
  walnutHighlight: '#2B58B8',
  walnutLip: '#0D1C44',
  walnutGroove: '#091433',
  walnutRecess: '#122456',

  cardSurface: '#FFFFFF',
  cardBorder: '#D4E1F5',

  boardIvory: '#FFFFFF',
  boardLine: '#334155',
  safeTileTint: '#FFFFFF',
  safeStarColor: '#FFB800',
  socketFill: '#FFFFFF',

  dieIvory: '#1E6FE9',
  dieHighlight: '#4B94FF',
  dieLip: '#0F47A6',

  textOnDark: '#FFFFFF',
  textOnCream: '#1E293B',
  textMuted: '#64748B',
  textMutedOnDark: '#A5BBE6',

  brass: '#FFB800',
  brassHighlight: '#FFD54F',
  brassLip: '#C68400',

  // Semantic aliases
  bg: '#0E1B48',
  bgElevated: '#183478',
  bgCard: '#FFFFFF',
  border: '#2B58B8',
  textPrimary: '#FFFFFF',
  textSecondary: '#A5BBE6',
  accentGold: '#FFB800',
  accentEmerald: '#00C853',
  danger: '#E53935',
  dangerLip: '#B71C1C',
  boardBg: '#FFFFFF',

  // New visual design tokens for the cosmic theme
  spaceTop: '#1D449E',
  spaceMid: '#163278',
  spaceBottom: '#0D1A45',
  spaceDeep: '#070F2B',
  headerBlue: '#2575FC',
  headerBlueDark: '#1753C4',
  headerBorder: '#3B82F6',
  pillBg: '#122557',
  pillBorder: '#2A4E9E',
  coinGold: '#FFB800',
  coinGoldGlow: '#FFE082',
  blueDieFace: '#1E6FE9',
  blueDieShadow: '#0F47A6',
  woodSignPlank: '#8D5B2F',
  woodSignDark: '#5A371B',
  woodSignRivet: '#E5A93C',
  ludo3DFace: '#FFA726',
  ludo3DExtrude: '#D84315',
};

export function getLayoutMode(width: number, height: number): LayoutMode {
  const minDim = Math.min(width, height);
  const isTablet = minDim >= 600 || Math.max(width, height) >= 960;
  if (!isTablet) {
    if (width > height * 1.15) {
      return 'tablet-landscape';
    }
    return 'phone-portrait';
  }
  return width >= height ? 'tablet-landscape' : 'tablet-portrait';
}
