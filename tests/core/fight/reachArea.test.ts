import { describe, expect, it } from 'vitest';
import { weaponryOf } from '../../../src/core/fight/attackChoices.ts';
import { reachArea } from '../../../src/core/fight/attackReach.ts';
import { beingOfFighter } from '../../../src/core/fight/fight.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('the whole reach of a chosen skill is painted (answer 871 A)', () => {
  it('covers the tiles a single blow can reach, none beyond, and not the user', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const state = reduce(base, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: Object.keys(base.characters),
      monsters: [],
    });
    const fight = state.fight;
    const user = fight?.fighters.find((each) => each.side === 'party');
    const being = user && beingOfFighter(state, user);
    const map = fight && state.maps[fight.map];
    const weaponry = being && weaponryOf(state, being, { kind: 'weapon', weapon: 0, skill: null });
    if (!user || !map || !weaponry) {
      throw new Error('no fighter');
    }
    const tiles = reachArea(map, user, { ...weaponry, range: 2 });
    expect(tiles.length).toBeGreaterThan(0);
    for (const tile of tiles) {
      expect(
        Math.max(Math.abs(tile.x - user.tile.x), Math.abs(tile.y - user.tile.y)),
      ).toBeLessThanOrEqual(2);
      expect(tile.x === user.tile.x && tile.y === user.tile.y).toBe(false);
    }
  });
});
