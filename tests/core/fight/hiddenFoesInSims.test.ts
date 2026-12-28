import { describe, expect, it } from 'vitest';
import { referenceParty, seasoned } from '../../../src/content/referenceParty.ts';
import { wonBy } from '../../../src/core/fight/difficulty.ts';
import { fighterHealth } from '../../../src/core/fight/fight.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

describe('a simulated fight with a foe nobody met (answer 696)', () => {
  const start = reduce(
    { ...seasoned(referenceParty()), profile: 'master' as const },
    {
      type: 'startFight',
      map: 'map_odd_bells',
      characters: Object.keys(seasoned(referenceParty()).characters),
      monsters: [],
    },
  );
  const fight = start.fight;
  if (!fight) {
    throw new Error('no fight');
  }
  const felled = (keepHidden: boolean) => ({
    ...fight,
    fighters: fight.fighters.map((each) =>
      each.side === 'foes' && !(keepHidden && each.hidden !== undefined)
        ? { ...each, wounds: fighterHealth(start, each).most }
        : each,
    ),
  });

  it('is won when only foes still unseen are left standing', () => {
    expect(fight.fighters.some((each) => each.hidden !== undefined)).toBe(true);
    expect(wonBy(start, felled(true))).toBe(true);
  });

  it('is not won while a seen foe still stands', () => {
    expect(wonBy(start, fight)).toBe(false);
  });
});
