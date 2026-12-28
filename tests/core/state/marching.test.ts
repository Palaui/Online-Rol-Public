import { describe, expect, it } from 'vitest';
import { characterStats } from '../../../src/core/character/stats.ts';
import { marchingOrder } from '../../../src/core/state/marching.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('the marching order (answer 692 A)', () => {
  const state = { ...startedCampaign(), profile: 'master' as const };
  const ids = Object.keys(state.characters);
  const armour = (id: string) => {
    const being = state.characters[id];
    return being ? characterStats(state, being).armourClass.value : 0;
  };

  it('puts the best defended first by default, and can be changed', () => {
    const order = marchingOrder(state, ids);
    expect(order.map(armour)).toEqual([...order.map(armour)].sort((a, b) => b - a));
    const last = order.at(-1) ?? '';
    const moved = reduce(state, { type: 'moveInMarch', character: last, by: -1 });
    expect(marchingOrder(moved, ids).at(-2)).toBe(last);
  });

  it('sends the first of the march furthest in when the party arrives', () => {
    const order = marchingOrder(state, ids);
    const first = order[0] ?? '';
    const last = order.at(-1) ?? '';
    const arrived = reduce(state, {
      type: 'startFight',
      map: 'map_old_bridge',
      characters: ids,
      monsters: [],
      exploring: true,
    });
    const tileOf = (id: string) =>
      arrived.fight?.fighters.find(
        (each) => each.source.kind === 'character' && each.source.id === id,
      )?.tile;
    const road = arrived.maps.map_old_bridge?.exits.find((exit) => exit.to === null)?.tile;
    const away = (id: string) => {
      const tile = tileOf(id);
      return tile && road ? Math.abs(tile.x - road.x) + Math.abs(tile.y - road.y) : 0;
    };
    expect(away(first)).toBeGreaterThanOrEqual(away(last));
  });
});
