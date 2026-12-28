import { describe, expect, it } from 'vitest';
import { fighterHealth } from '../../../src/core/fight/fight.ts';
import { fleeTurnsLeft, foeMood } from '../../../src/core/fight/foeMood.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function meadow(exploring: boolean) {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const state = reduce(base, {
    type: 'startFight',
    map: 'map_goat_meadow',
    characters: Object.keys(base.characters),
    monsters: [],
    exploring,
  });
  const fight = state.fight;
  const goat = fight?.fighters.find((each) => each.side === 'foes');
  const hero = fight?.fighters.find((each) => each.side === 'party');
  if (!fight || !goat || !hero) {
    throw new Error('no meadow');
  }
  return { state, fight, goat, hero };
}

describe('what each foe is doing (answer 869 B)', () => {
  it('is still while the party explores unseen, and attacks once the fight is on', () => {
    const exploring = meadow(true);
    expect(foeMood(exploring.state, exploring.fight, exploring.goat)).toBe('still');
    const fighting = meadow(false);
    expect(foeMood(fighting.state, fighting.fight, fighting.goat)).toBe('attacking');
    expect(foeMood(fighting.state, fighting.fight, fighting.hero)).toBeNull();
  });

  it('flees when hurt if its family runs, and says how many turns are left', () => {
    const { state, fight, goat } = meadow(false);
    const goats = state.monsterFamilies.family_monster_goats;
    if (!goats) {
      throw new Error('no goats');
    }
    const running = {
      ...state,
      monsterFamilies: {
        ...state.monsterFamilies,
        family_monster_goats: { ...goats, behaviours: ['fleeHurt' as const] },
      },
    };
    const hurt = { ...goat, wounds: fighterHealth(state, goat).most - 1, fled: 1 };
    expect(foeMood(running, fight, hurt)).toBe('fleeing');
    expect(fleeTurnsLeft(hurt)).toBe(1);
  });
});
