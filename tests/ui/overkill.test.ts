import { describe, expect, it } from 'vitest';
import type { SkillOutcome } from '../../src/core/fight/attack.ts';
import type { Weaponry } from '../../src/core/fight/attackChoices.ts';
import { outcomeLines } from '../../src/ui/fightActions.ts';

const BLOW = {
  name: 'Atac',
  range: 1,
  skill: { effect: 'damage', distance: 0, area: 'single', size: 1 },
} as unknown as Weaponry;

function struck(damage: number): SkillOutcome {
  return {
    rolled: true,
    targets: [{ id: 'goat', name: 'Cabra 4' } as SkillOutcome['targets'][number]],
    hits: [
      { fighter: 'goat', hit: true, damage, healing: 0, to: null, armourClass: 9, power: damage },
    ],
    userTo: null,
    extraMovement: 0,
    spendsMovement: false,
    stunsUser: false,
  };
}

describe('a blow bigger than the health left says so (table playtest)', () => {
  it('tells the health the foe really had', () => {
    const [, line] = outcomeLines(struck(4), BLOW, 12, 0, () => 1);
    expect(line).toMatch(/= −4, però només li quedava 1 de vida$/);
    const [, plain] = outcomeLines(struck(4), BLOW, 12, 0, () => 5);
    expect(plain).toMatch(/= −4$/);
  });
});
