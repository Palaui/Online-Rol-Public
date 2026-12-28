import { describe, expect, it } from 'vitest';
import { rollText } from '../../src/ui/rollText.ts';

describe('roll breakdowns (answer 457 A)', () => {
  it('names each modifier with its short name and adds them up', () => {
    expect(
      rollText({
        spec: { count: 1, sides: 20, modifier: 2 },
        faces: [14],
        parts: [{ key: 'armourClassReduction', value: 2 }],
        against: { key: 'armourClass', value: 15 },
      }),
    ).toBe('d20 14 + Pr 2 = 16 contra CA 15');
  });

  it('says whether a blow hits or misses (answer 870 A)', () => {
    const blow = {
      spec: { count: 1, sides: 20, modifier: 2 },
      faces: [7],
      parts: [{ key: 'armourClassReduction', value: 2 }],
      against: { key: 'armourClass' as const, value: 10 },
    };
    expect(rollText({ ...blow, hit: false })).toBe('d20 7 + Pr 2 = 9 contra CA 10 · falla');
    expect(rollText({ ...blow, hit: true })).toBe('d20 7 + Pr 2 = 9 contra CA 10 · encerta');
  });

  it('shows plain dice plainly, and loose modifiers as numbers', () => {
    expect(rollText({ spec: { count: 1, sides: 20, modifier: 0 }, faces: [9] })).toBe('d20 9');
    expect(rollText({ spec: { count: 2, sides: 6, modifier: -1 }, faces: [3, 4] })).toBe(
      '2d6 (3+4) − 1 = 6',
    );
  });

  it('tells only the master about the hidden shift of a 20', () => {
    const roll = {
      spec: { count: 1, sides: 20, modifier: 1 },
      faces: [20],
      parts: [{ key: 'initiative', value: 1 }],
    };
    expect(rollText(roll)).toBe('d20 20 + Ini 1 = 21');
    expect(rollText(roll, true)).toBe('d20 20 + Ini 1 = 21 (ocult +3 → 24)');
  });
});
