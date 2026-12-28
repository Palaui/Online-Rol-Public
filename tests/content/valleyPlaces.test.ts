import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

describe('the fixed places of the Vall de Bruma (Content 3.2)', () => {
  it('puts wolves past the narrow Pont Vell, and a hidden green chest', () => {
    const state = sampleCampaign();
    expect(state.places.place_old_bridge?.maps).toEqual(['map_old_bridge']);
    const bridge = state.maps.map_old_bridge;
    expect(bridge?.foes.map((foe) => foe.template).sort()).toEqual([
      'monster_alpha_wolf',
      'monster_wolf_cub',
      'monster_wolf_cub',
      'monster_wolf_cub',
    ]);
    expect(bridge?.secrets[0]?.contents).toContainEqual({
      kind: 'gem',
      gem: 'gem_passive_falcon_eye',
    });
  });

  it('hides the reed snake among the frogs of the Canyar, with a green chest', () => {
    const reeds = sampleCampaign().maps.map_reed_beds;
    const snake = reeds?.foes.find((foe) => foe.template === 'monster_reed_snake');
    expect(snake?.hidden).toBe(13);
    expect(reeds?.secrets[0]?.contents).toContainEqual({
      kind: 'gem',
      gem: 'gem_passive_sixth_sense',
    });
  });

  it('keeps the hermit, who heals for two coins, at Santa Bruma', () => {
    const state = sampleCampaign();
    expect(state.places.place_hermitage?.maps).toEqual(['map_hermitage']);
    const hermit = state.maps.map_hermitage?.people[0];
    expect(hermit?.healPrice).toBe(2);
    expect(state.maps.map_hermitage?.foes).toEqual([]);
  });
});

describe('one map to explore for each place (answer 488 A)', () => {
  it('leaves other maps only to the floors of a building and the depths of a dungeon', async () => {
    const { sampleCampaign } = await import('../../src/content/sampleCampaign.ts');
    const { maps, places } = sampleCampaign();
    const placed = new Set(Object.values(places).flatMap((place) => place.maps));
    const deeper = Object.values(places).flatMap((place) => {
      const reached = [...place.maps];
      for (let index = 0; index < reached.length; index += 1) {
        for (const exit of maps[reached[index] ?? '']?.exits ?? []) {
          if (exit.to && !placed.has(exit.to) && !reached.includes(exit.to)) {
            reached.push(exit.to);
          }
        }
      }
      return reached.slice(place.maps.length).map((map) => `${place.id}:${map}`);
    });
    expect(deeper.sort()).toEqual([
      'place_bat_cave:map_bat_mother',
      'place_hermitage:map_hermitage_crypt',
      'place_lake_mill:map_mill_attic',
      'place_lake_mill:map_mill_library',
      'place_old_mine:map_old_mine_lake',
      'place_riudarenes:map_riudarenes_bank',
      'place_riudarenes:map_tavern_cellar',
      'place_riudarenes:map_tavern_upstairs',
      'place_vein_anchor:map_vein_home_cellar',
      'place_vein_anchor:map_vein_home_top',
      'place_vein_anchor:map_vein_home_upper',
    ]);
    for (const place of Object.values(places)) {
      expect(place.maps.length, place.id).toBeLessThanOrEqual(1);
    }
  });
});

describe('looks for completing a place (answer 488 A)', () => {
  it('ask only for places that have fights to win', async () => {
    const { sampleCampaign } = await import('../../src/content/sampleCampaign.ts');
    const { fightMaps } = await import('../../src/core/world/progress.ts');
    const state = sampleCampaign();
    for (const look of Object.values(state.looks)) {
      if (look.reward?.kind === 'place') {
        const place = state.places[look.reward.id];
        expect(place && fightMaps(state, place).length > 0, look.id).toBe(true);
      }
    }
  });
});
