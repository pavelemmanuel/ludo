import React from 'react';
import Svg, { Circle, Image as SvgImage, Polygon, Rect } from 'react-native-svg';
import { BASE_SLOT_COORDS, HOME_PATH_COORDS, MAIN_TRACK_COORDS, PLAYER_COLORS } from '../../engine/rulesets';
import { BOARD_THEMES, BoardStyle } from '../theme/appearance';
import { COAST_ISLAND, COURT_INLAY } from '../theme/tabletopAssets';

const BOARD_CORNERS = [[0, 0], [9, 0], [9, 9], [0, 9]] as const;

export function BoardPreview({ board, size }: { board: BoardStyle; size: number }) {
  const theme = BOARD_THEMES[board];
  const baseArtwork = board === 'coast' ? COAST_ISLAND : board === 'court' ? COURT_INLAY : null;
  return (
    <Svg accessible={false} width={size} height={size} viewBox="-0.4 -0.4 15.8 15.8">
      <Rect x={-0.4} y={-0.4} width={15.8} height={15.8} rx={0.6} fill={theme.frame} />
      <Rect width={15} height={15} fill={theme.track} rx={0.13} />
      {MAIN_TRACK_COORDS.map(([row, col]) => (
        <Rect key={`${row},${col}`} x={col} y={row} width={1} height={1} fill={theme.track} stroke={theme.line} strokeWidth={0.05} />
      ))}
      {PLAYER_COLORS.map((color, index) => {
        const [x, y] = BOARD_CORNERS[index];
        return (
          <React.Fragment key={color}>
            <Rect x={x} y={y} width={6} height={6} rx={0.13} fill={board === 'coast' ? theme.surface : theme.colors[color]} />
            {baseArtwork ? (
              <SvgImage x={x + 0.35} y={y + 0.35} width={5.3} height={5.3} href={baseArtwork} />
            ) : (
              <Rect x={x + 1} y={y + 1} width={4} height={4} rx={board === 'arcade' ? 0.15 : 0.66} fill={theme.surface} />
            )}
            {BASE_SLOT_COORDS[color].map(([row, col]) => (
              <Circle
                key={`${row},${col}`}
                cx={col + 0.5}
                cy={row + 0.5}
                r={0.56}
                fill={baseArtwork ? theme.colors[color] : theme.surface}
                stroke={theme.colors[color]}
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
