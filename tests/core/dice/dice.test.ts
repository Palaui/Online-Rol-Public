import { describe, expect, it } from 'vitest';
import {
  CHECK_FACES,
  criticalOf,
  D20,
  hiddenShift,
  KEPT_ROLLS,
  notation,
  parseNotation,
  type Roll,
  realTotal,
  rollCheck,
  rollFaces,
  rollsFor,
  shownTotal,
  withRoll,
} from '../../../src/core/dice/dice.ts';
import { seededRandom } from '../../../src/core/random.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { testCampaign } from '../state/testCampaign.ts';

const d20 = { count: 1, sides: 20, modifier: 0 };
const roll = (faces: number[], spec = d20): Roll => ({
  who: 'Nil',
  at: 1,
  reason: '',
  spec,
  faces,
});

describe('dice (Mechanics 2.3)', () => {
  it('rolls any die, even a d7, within its faces', () => {
    expect(rollFaces({ count: 3, sides: 7, modifier: 0 }, () => 0)).toEqual([1, 1, 1]);
    expect(rollFaces({ count: 2, sides: 7, modifier: 0 }, () => 0.9999)).toEqual([7, 7]);
  });

  it('reads and writes the usual notation', () => {
    expect(parseNotation('2d6+1')).toEqual({ count: 2, sides: 6, modifier: 1 });
    expect(parseNotation(' d20 ')).toEqual(d20);
    expect(parseNotation('3D7 - 2')).toEqual({ count: 3, sides: 7, modifier: -2 });
    expect(parseNotation('2d1')).toBeNull();
    expect(parseNotation('fireball')).toBeNull();
    expect(notation({ count: 2, sides: 6, modifier: -1 })).toBe('2d6-1');
    expect(notation(d20)).toBe('1d20');
  });

  it('gives a critical (17 or more) a hidden +3 and a fumble (7 or less) a hidden −3, only on a d20', () => {
    expect(shownTotal(roll([17]))).toBe(17);
    expect(realTotal(roll([17]))).toBe(20);
    expect(realTotal(roll([7]))).toBe(4);
    expect(hiddenShift(roll([8]))).toBe(0);
    expect(hiddenShift(roll([16]))).toBe(0);
    expect(hiddenShift(roll([1], { count: 1, sides: 6, modifier: 0 }))).toBe(0);
    expect(realTotal(roll([20, 12, 7], { count: 3, sides: 20, modifier: 2 }))).toBe(41);
  });

  it('rolls a d20 as four d5 underneath: 4 to 20, mostly near 12 (Marc, 2026-11-08)', () => {
    const counts = (pick: (face: number) => boolean) => CHECK_FACES.filter(pick).length;
    expect(CHECK_FACES).toHaveLength(625);
    expect(Math.min(...CHECK_FACES)).toBe(4);
    expect(Math.max(...CHECK_FACES)).toBe(20);
    expect(counts((face) => face === 12)).toBe(85);
    expect(counts((face) => face <= 7)).toBe(35);
    expect(counts((face) => face >= 17)).toBe(35);
    const faces = rollFaces(D20, seededRandom(3));
    expect(faces[0]).toBeGreaterThanOrEqual(4);
    expect(rollCheck(seededRandom(5))).toBeLessThanOrEqual(20);
  });

  it('shows no critical nor fumble on a plain d20, as loot is rolled', () => {
    expect(criticalOf(roll([18]), 18)).toBe('high');
    expect(criticalOf({ ...roll([18]), plain: true }, 18)).toBeNull();
    expect(criticalOf({ ...roll([3]), plain: true }, 3)).toBeNull();
  });
});

describe('roll log (Mechanics 2.4)', () => {
  it('keeps the newest rolls, up to the limit', () => {
    let rolls: Roll[] = [];
    for (let at = 0; at < KEPT_ROLLS + 5; at += 1) {
      rolls = withRoll(rolls, { ...roll([5]), at });
    }
    expect(rolls).toHaveLength(KEPT_ROLLS);
    expect(rolls[0]?.at).toBe(5);
  });

  it('shows the master everything and players the last 10', () => {
    const rolls = Array.from({ length: 30 }, (_, at) => ({ ...roll([5]), at }));
    expect(rollsFor(rolls, true)).toHaveLength(30);
    expect(rollsFor(rolls, false).map((each) => each.at)).toEqual([
      20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
    ]);
  });

  it('writes valid rolls down and saves them, refusing impossible ones', () => {
    const state = reduce(testCampaign(), { type: 'roll', roll: { ...roll([17]), reason: 'Atac' } });
    expect(state.rolls).toHaveLength(1);
    expect(restoreState(serializeState(state))).toEqual(state);
    const before = testCampaign();
    expect(reduce(before, { type: 'roll', roll: roll([21]) })).toBe(before);
    expect(reduce(before, { type: 'roll', roll: roll([3, 4]) })).toBe(before);
  });
});
