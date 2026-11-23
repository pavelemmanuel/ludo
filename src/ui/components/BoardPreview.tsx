import React from 'react';
import Svg, { Circle, Image as SvgImage, Polygon, Rect } from 'react-native-svg';
import { BASE_SLOT_COORDS, HOME_PATH_COORDS, MAIN_TRACK_COORDS, PLAYER_COLORS } from '../../engine/rulesets';
import { BOARD_THEMES, BoardStyle } from '../theme/appearance';
import { BOARD_BASE_ARTWORK } from '../theme/tabletopAssets';
import { PLAYER_PALETTES } from '../theme/tokens';

const BOARD_CORNERS = [[0, 0], [9, 0], [9, 9], [0, 9]] as const;

export function BoardPreview({ board, size }: { board: BoardStyle; size: number }) {
  const theme = BOARD_THEMES[board];
  const baseArtwork = BOARD_BASE_ARTWORK[board];
  const isGarden = board === 'garden';
  const cornerInset = theme.homeTray ? 0.18 : 0.35;
  return (
    <Svg accessible={false} width={size} height={size} viewBox="-0.4 -0.4 15.8 15.8">
      <Rect x={-0.4} y={-0.4} width={15.8} height={15.8} rx={0.6} fill={isGarden ? theme.backdrop[1] : theme.frame} />
      {isGarden ? (
        <>
          <Rect x={-0.23} y={5.77} width={15.46} height={3.46} rx={0.35} fill={theme.rim} />
          <Rect x={5.77} y={-0.23} width={3.46} height={15.46} rx={0.35} fill={theme.rim} />
        </>
      ) : (
        <Rect width={15} height={15} fill={theme.homeTray ? theme.surface : theme.track} rx={0.13} />
      )}
      {MAIN_TRACK_COORDS.map(([row, col]) => (
        <Rect key={`${row},${col}`} x={col} y={row} width={1} height={1} fill={theme.track} stroke={theme.line} strokeWidth={0.05} />
      ))}
      {PLAYER_COLORS.map((color, index) => {
        const [x, y] = BOARD_CORNERS[index];
        const palette = PLAYER_PALETTES[color];
        return (
          <React.Fragment key={color}>
            {!theme.homeTray && (
              <Rect x={x} y={y} width={6} height={6} rx={0.13} fill={board === 'coast' ? theme.surface : theme.colors[color]} />
            )}
            {baseArtwork ? (
              <SvgImage x={x + cornerInset} y={y + cornerInset} width={6 - 2 * cornerInset} height={6 - 2 * cornerInset} href={baseArtwork} />
            ) : (
              <Rect x={x + 1} y={y + 1} width={4} height={4} rx={board === 'arcade' ? 0.15 : 0.66} fill={theme.surface} />
            )}
            {theme.homeTray && (
              <Rect x={x + 1.03} y={y + 1.03} width={3.94} height={3.94} rx={0.68} fill={theme.colors[color]} stroke={palette.dark} strokeWidth={0.08} />
            )}
            {BASE_SLOT_COORDS[color].map(([row, col]) => (
              <Circle
                key={`${row},${col}`}
                cx={col + 0.5}
                cy={row + 0.5}
                r={0.56}
                fill={theme.homeTray ? palette.dark : baseArtwork ? theme.colors[color] : theme.surface}
                stroke={theme.homeTray ? palette.dark : theme.colors[color]}
                strokeWidth={0.12}
              />
            ))}
            {HOME_PATH_COORDS[color].map(([row, col]) => (
              <Rect
                key={`${row},${col}`}
                x={col}
                y={row}
                width={1}
                height={1}
                rx={board === 'coast' ? 0.13 : 0}
                fill={theme.colors[color]}
                stroke={theme.line}
                strokeWidth={0.05}
              />
            ))}
          </React.Fragment>
        );
      })}
      <Polygon points="6,6 7.5,7.5 6,9" fill={theme.colors.RED} />
      <Polygon points="6,6 9,6 7.5,7.5" fill={theme.colors.GREEN} />
      <Polygon points="9,6 9,9 7.5,7.5" fill={theme.colors.YELLOW} />
      <Polygon points="6,9 9,9 7.5,7.5" fill={theme.colors.BLUE} />
    </Svg>
  );
}
