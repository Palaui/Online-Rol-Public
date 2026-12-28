import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { MAP_STYLES } from '../../../src/core/map/battleMap.ts';
import { generateBattleMap, styleFor } from '../../../src/core/map/generator.ts';
import { mapFromText, mapTextProblem } from '../../../src/core/map/mapText.ts';
import { reachable } from '../../../src/core/map/pathing.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });

describe('generated battle maps (Mechanics 6.5)', () => {
  it('are valid maps, the same for the same seed, and can be crossed from left to right', () => {
    for (const style of MAP_STYLES) {
      for (const seed of [1, 2, 3, 42]) {
        const text = generateBattleMap(style, seed, 'Prova');
        expect([style, mapTextProblem(text)]).toEqual([style, null]);
        expect(generateBattleMap(style, seed, 'Prova')).toEqual(text);
        const map = mapFromText('map_test', text);
        const starts = Array.from({ length: map.height }, (_, y) => ({ x: 0, y })).filter(
          (tile) => reachable(map, tile, 0).size > 0 && map.tiles[tile.y * map.width] !== '#',
        );
        const crosses = starts.some((start) =>
          [...reachable(map, start, 999).keys()].some((key) => key.startsWith(`${map.width - 1},`)),
        );
        expect([style, seed, crosses]).toEqual([style, seed, true]);
      }
    }
  });

  it('follow the kind of place first and then its terrain', () => {
    expect(styleFor('dungeon', 'plains')).toBe('cave');
    expect(styleFor('mine', 'mountains')).toBe('mine');
    expect(styleFor('tower', 'plains')).toBe('dungeon');
    expect(styleFor('castle', 'forest')).toBe('castle');
    expect(styleFor('village', 'mountains')).toBe('rocks');
    expect(styleFor('camp', 'swamp')).toBe('swamp');
  });
});

describe('battle maps of a place (Mechanics 6.5)', () => {
  it('are generated, linked and unlinked by the master, and leave when the map is deleted', () => {
    const before = master().places.place_old_mine?.maps ?? [];
    let state = reduce(master(), { type: 'generatePlaceMap', place: 'place_old_mine', seed: 7 });
    const made = state.places.place_old_mine?.maps.at(-1);
    expect(state.places.place_old_mine?.maps).toEqual([...before, made]);
    expect(made && state.maps[made]?.name.startsWith('Mina Vella')).toBe(true);
    expect(made && state.maps[made]?.style).toBe('mine');
    state = reduce(state, {
      type: 'linkPlaceMap',
      place: 'place_old_mine',
      map: 'map_forest_clearing',
      linked: true,
    });
    expect(state.places.place_old_mine?.maps).toEqual([...before, made, 'map_forest_clearing']);
    state = reduce(state, { type: 'deleteMap', map: 'map_forest_clearing' });
    expect(state.places.place_old_mine?.maps).toEqual([...before, made]);
    expect(state.places.place_black_spring?.maps).toEqual(['map_black_spring']);
    const player = sampleCampaign();
    expect(reduce(player, { type: 'generatePlaceMap', place: 'place_old_mine', seed: 1 })).toBe(
      player,
    );
  });
});
