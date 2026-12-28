import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { terrainAt } from '../../src/core/map/battleMap.ts';

describe('the tavern’s floors (Content)', () => {
  const state = sampleCampaign();
  const market = state.maps.map_riudarenes_market;
  const upstairs = state.maps.map_tavern_upstairs;
  const cellar = state.maps.map_tavern_cellar;

  it('are explored freely, like the market and the hermitage', () => {
    for (const map of [market, upstairs, cellar, state.maps.map_hermitage]) {
      expect(map?.roam).toBe(true);
    }
  });

  it('go up by the stairs in sight, over the market', () => {
    const stairs = market?.exits.find((exit) => exit.to === 'map_tavern_upstairs');
    expect(stairs?.hidden).toBeUndefined();
    expect(upstairs?.below).toEqual({ map: 'map_riudarenes_market', x: 10, y: 20 });
    expect(upstairs?.exits.map((exit) => exit.to)).toEqual(['map_riudarenes_market']);
  });

  it('go down by a trapdoor found with Perception, to a potion in each of two chests', () => {
    const trapdoor = market?.exits.find((exit) => exit.to === 'map_tavern_cellar');
    expect(trapdoor?.hidden).toBe(12);
    expect(cellar?.exits.map((exit) => exit.to)).toEqual(['map_riudarenes_market']);
    const chests = (cellar?.secrets ?? []).filter((secret) => secret.kind === 'chest');
    expect(chests.map((chest) => chest.contents)).toEqual([
      [{ kind: 'gem', gem: 'gem_consumable_potion' }],
      [{ kind: 'gem', gem: 'gem_consumable_potion' }],
    ]);
  });

  it('keep the way from the kitchen to the bar free, and the Pau del Pas plaque on the batlle’s house (answers 643 A and 646 A)', () => {
    const gap = { x: 25, y: 25 };
    expect(market && terrainAt(market, gap)).toBe('floor');
    expect(market?.secrets.some((each) => each.tile.x === gap.x && each.tile.y === gap.y)).toBe(
      false,
    );
    const plaque = market?.secrets.find((each) => each.text?.includes('casa del batlle'));
    const batlle = market?.people.find((each) => each.name.includes('batlle'));
    const wall =
      plaque && market ? terrainAt(market, { x: plaque.tile.x, y: plaque.tile.y - 1 }) : null;
    expect(wall).toBe('wall');
    const distance =
      plaque && batlle
        ? Math.max(Math.abs(plaque.tile.x - batlle.tile.x), Math.abs(plaque.tile.y - batlle.tile.y))
        : Number.POSITIVE_INFINITY;
    expect(distance).toBeLessThanOrEqual(2);
  });
});
