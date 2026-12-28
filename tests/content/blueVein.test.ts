import { describe, expect, it } from 'vitest';
import { estimateDifficulty } from '../../src/core/fight/difficulty.ts';
import { forgedWeapon } from '../../src/core/gems/merging.ts';
import { canWalk, type Tile, terrainAt, tileKey } from '../../src/core/map/battleMap.ts';
import { seededRandom } from '../../src/core/random.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { withMapReached } from '../../src/core/world/progress.ts';
import { startedCampaign } from './startingParty.ts';

const UPGRADES: Readonly<Record<string, string>> = {
  gem_passive_brave_heart: 'gem_passive_steady_heart',
  gem_passive_leather_skin: 'gem_passive_stone_skin',
  gem_passive_light_feet: 'gem_passive_wind_feet',
};

const BLUE_WEAPONS: Readonly<Record<string, string>> = {
  weapon_old_sword: 'weapon_long_sword',
  weapon_hunting_bow: 'weapon_yew_bow',
  weapon_mace_and_buckler: 'weapon_steel_mace',
};

function geared(state: GameState): GameState {
  const characters = Object.fromEntries(
    Object.entries(state.characters).map(([id, character]) => {
      const passives = character.passives.map((piece, index) => {
        if (index === 0) {
          return { kind: 'gem' as const, gem: 'gem_passive_oak_heart' };
        }
        const better = piece && UPGRADES[piece.gem];
        return piece && better ? { ...piece, gem: better } : piece;
      });
      const weapons = character.weapons.map((piece) => {
        const blue = piece && state.weapons[BLUE_WEAPONS[piece.weapon] ?? ''];
        return blue ? forgedWeapon(blue) : piece;
      });
      return [id, { ...character, passives, weapons }];
    }),
  );
  return { ...state, characters };
}

function firstHall(state: GameState): GameState {
  const vein = state.maps.map_blue_vein;
  if (!vein) {
    throw new Error('no vein');
  }
  const hall = {
    ...vein,
    id: 'hall',
    foes: vein.foes.filter((foe) => foe.tile.x < 18 && foe.tile.y < 8),
  };
  return { ...state, maps: { ...state.maps, hall } };
}

const rating = (state: GameState) =>
  estimateDifficulty(
    state,
    { map: 'hall', characters: Object.keys(state.characters), monsters: [] },
    seededRandom(7),
    16,
  )?.rating;

describe('the Vena Blava, the hidden dungeon (Content 3.2)', () => {
  it('is hidden, behind a secret door in the corner of the Font Negra well', () => {
    const state = startedCampaign();
    expect(state.places.place_blue_vein?.discovered).toBe(false);
    const spring = state.maps.map_black_spring;
    const exit = spring?.exits.find((each) => each.to === 'map_blue_vein');
    expect(exit?.tile).toEqual({ x: 27, y: 23 });
    const door = spring?.secrets.find(
      (secret) => secret.kind === 'door' && secret.tile.x === 26 && secret.tile.y === 23,
    );
    expect(door?.difficulty).toBe(15);
    expect(state.maps.map_blue_vein?.exits[0]?.to).toBe('map_black_spring');
    const found = withMapReached(state, 'map_black_spring', 'map_blue_vein');
    expect(found.places.place_blue_vein?.discovered).toBe(true);
    expect(
      Object.values(found.paths).find((path) => path.to === 'place_blue_vein')?.discovered,
    ).toBe(true);
  });

  it('lets the party reach every foe and chest from the door', () => {
    const vein = startedCampaign().maps.map_blue_vein;
    if (!vein) {
      throw new Error('no vein');
    }
    const reached = new Set([tileKey({ x: 1, y: 1 })]);
    const queue: Tile[] = [{ x: 1, y: 1 }];
    for (let tile = queue.shift(); tile; tile = queue.shift()) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const next = { x: tile.x + dx, y: tile.y + dy };
        const terrain = terrainAt(vein, next);
        if ((canWalk(terrain) || terrain === 'water') && !reached.has(tileKey(next))) {
          reached.add(tileKey(next));
          queue.push(next);
        }
      }
    }
    const things = [
      ...vein.foes.map((foe) => foe.tile),
      ...vein.secrets.filter((each) => each.kind === 'chest').map((each) => each.tile),
    ];
    expect(things.filter((tile) => !reached.has(tileKey(tile)))).toEqual([]);
  });

  it('is no easy first hall for the starting party, and fair for one with blue weapons (answer 377 A)', () => {
    const start = firstHall(startedCampaign());
    expect(rating(start)).not.toBe('easy');
    expect(rating(geared(start))).not.toBe('deadly');
  });
});
