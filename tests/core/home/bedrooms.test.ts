import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  bedroomOf,
  bedroomPlates,
  homeBedrooms,
  ownerOf,
} from '../../../src/core/home/bedrooms.ts';
import { terrainAt } from '../../../src/core/map/battleMap.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const PLAYERS = ['character_nil', 'character_lluc', 'character_greta', 'character_berta'];

function campaign(profile: GameState['profile'] = 'master'): GameState {
  return { ...sampleCampaign(), profile };
}

describe('the players’ bedrooms in the Racó (answers 593 A, 594 A, 599 A)', () => {
  it('finds four bedrooms of thirty squares, each with its door and wardrobe', () => {
    const places = homeBedrooms(campaign());
    expect(places.map((place) => place.bedroom)).toEqual([1, 2, 3, 4]);
    for (const place of places) {
      expect([place.bedroom, place.tiles.length]).toEqual([place.bedroom, 30]);
      expect([place.bedroom, place.door !== null, place.wardrobe !== null]).toEqual([
        place.bedroom,
        true,
        true,
      ]);
    }
  });

  it('gives each player a bedroom by their order', () => {
    const state = campaign();
    expect(PLAYERS.map((id) => bedroomOf(state, id))).toEqual([1, 2, 3, 4]);
    expect(ownerOf(state, 3)).toBe('character_greta');
  });

  it('lets the master swap bedrooms, never a player', () => {
    const swapped = reduce(campaign(), {
      type: 'setBedroom',
      character: 'character_nil',
      bedroom: 4,
    });
    expect(PLAYERS.map((id) => bedroomOf(swapped, id))).toEqual([4, 2, 3, 1]);
    expect(isGameState(swapped)).toBe(true);
    const player = campaign('player');
    expect(reduce(player, { type: 'setBedroom', character: 'character_nil', bedroom: 4 })).toBe(
      player,
    );
  });

  it('puts a plate with the owner beside each bedroom’s door, outside', () => {
    const state = campaign();
    const plates = ['map_vein_home_upper', 'map_vein_home_top'].flatMap((id) => {
      const map = state.maps[id];
      return map
        ? bedroomPlates(state, map).map((plate) => ({
            character: plate.character,
            floor: terrainAt(map, plate.tile) === 'floor',
          }))
        : [];
    });
    expect(plates).toEqual(PLAYERS.map((character) => ({ character, floor: true })));
  });
});
