import { describe, expect, it } from 'vitest';
import {
  DICE_LANDING_PROGRESS,
  DICE_TUMBLE_MS,
  getDiceRollFrame,
  PIP_LAYOUTS,
} from '../../src/ui/components/diceGeometry';

const values = [1, 2, 3, 4, 5, 6];

describe('dice roll geometry', () => {
  it('starts face-on and settles flat on every engine-selected number', () => {
    for (const previous of values) {
      for (const result of values) {
        for (const [progress, visibleValue] of [[0, previous], [1, result]]) {
          const { faces } = getDiceRollFrame(previous, result, progress);
          expect(faces.map((face) => face.number)).toEqual([visibleValue]);
          const corners = faces[0].points.split(' ').map((point) =>
            point.split(',').map((coordinate) => Math.round(Number(coordinate)) || 0)
          );
          expect(corners).toEqual([[0, 0], [60, 0], [60, 60], [0, 60]]);
          expect(faces[0].pips).toHaveLength(PIP_LAYOUTS[visibleValue].length);
        }
      }
    }
  });

  it('exposes every numbered side during each roll and bounces after landing', () => {
    for (const previous of values) {
      for (const result of values) {
        const visibleValues = new Set<number>();
        for (let elapsed = 0; elapsed < DICE_TUMBLE_MS; elapsed += 16) {
          const { faces } = getDiceRollFrame(previous, result, elapsed / DICE_TUMBLE_MS);
          expect(faces.length).toBeLessThanOrEqual(3);
          for (const face of faces) visibleValues.add(face.number);
        }
        expect([...visibleValues].sort()).toEqual(values);
      }
    }

    expect(getDiceRollFrame(2, 4, DICE_LANDING_PROGRESS).lift).toBeCloseTo(0);
    expect(getDiceRollFrame(2, 4, 0.82).lift).toBeGreaterThan(0);
    expect(getDiceRollFrame(2, 4, 1).lift).toBeCloseTo(0);
  });
});
