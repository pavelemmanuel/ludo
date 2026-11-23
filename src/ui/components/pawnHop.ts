type BoardCoordinate = readonly [row: number, col: number];

const HOP_SAMPLES = [0.25, 0.5, 0.75, 1] as const;

export function getPawnHopKeyframes(path: readonly BoardCoordinate[]) {
  const first = path[0];
  if (!first) return [];

  const waypoints = [{ step: 0, row: first[0], col: first[1] }];
  for (let index = 1; index < path.length; index++) {
    const [previousRow, previousCol] = path[index - 1];
    const [row, col] = path[index];
    const vertical = col === previousCol && row !== previousRow;
    // On vertical steps, a small bow toward the center separates the hop
    // from the line of travel. Each step still lands on its cell center.
    const bow = vertical ? (col < 7 ? 0.28 : -0.28) : 0;
    for (const sample of HOP_SAMPLES) {
      const lift = 4 * sample * (1 - sample);
      waypoints.push({
        step: index - 1 + sample,
        row: previousRow + (row - previousRow) * sample - 0.82 * lift,
        col: previousCol + (col - previousCol) * sample + bow * lift,
      });
    }
  }
  return waypoints;
}
