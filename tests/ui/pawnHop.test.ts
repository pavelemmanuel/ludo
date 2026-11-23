import { describe, expect, it } from 'vitest';
import { getPawnHopKeyframes } from '../../src/ui/components/pawnHop';

describe('pawn hop trajectory', () => {
  it('lifts above the top row and lands on every cell on the path', () => {
    const frames = getPawnHopKeyframes([[0, 6], [0, 7], [0, 8], [1, 8]]);
    expect(frames.find(({ step }) => step === 0.5)?.row).toBeLessThan(0);
    expect(frames.filter(({ step }) => Number.isInteger(step))).toEqual([
      { step: 0, row: 0, col: 6 },
      { step: 1, row: 0, col: 7 },
      { step: 2, row: 0, col: 8 },
      { step: 3, row: 1, col: 8 },
    ]);
  });

  it('bows away from the travel line on upward and downward steps', () => {
    const up = getPawnHopKeyframes([[7, 0], [6, 0]]);
    const down = getPawnHopKeyframes([[6, 14], [7, 14]]);
    expect(up.find(({ step }) => step === 0.5)?.col).toBeGreaterThan(0);
    expect(down.find(({ step }) => step === 0.5)?.col).toBeLessThan(14);
    expect(up.at(-1)).toEqual({ step: 1, row: 6, col: 0 });
    expect(down.at(-1)).toEqual({ step: 1, row: 7, col: 14 });
  });
});
