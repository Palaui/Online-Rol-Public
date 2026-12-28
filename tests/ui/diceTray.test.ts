import { describe, expect, it } from 'vitest';
import type { Roll } from '../../src/core/dice/dice.ts';
import { newRolls } from '../../src/ui/diceTray.ts';

const roll = (at: number, faces: number[], sides = 20): Roll => ({
  who: 'Nil',
  at,
  reason: 'Atac',
  spec: { count: faces.length, sides, modifier: 0 },
  faces,
});

describe('the dice tray (Screens 7.2)', () => {
  it('shows only rolls that are new and recent, even when the list comes back as new objects', () => {
    const old = roll(1000, [5]);
    const before = [old];
    const again = [{ ...old }, roll(50_000, [12])];
    expect(newRolls(before, again, 55_000).map((each) => each.faces)).toEqual([[12]]);
    expect(newRolls(before, before, 55_000)).toEqual([]);
    expect(newRolls([], [roll(1000, [3])], 200_000)).toEqual([]);
  });
});
