import { describe, expect, it } from 'vitest';
import { estimateDifficulty, SIMULATED_FIGHTS } from '../../src/core/fight/difficulty.ts';
import { canWalk, type Tile, terrainAt, tileKey } from '../../src/core/map/battleMap.ts';
import { seededRandom } from '../../src/core/random.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { BAT_CAVE_ROOMS } from './fixtures/dungeonRooms.ts';
import { startedCampaign } from './startingParty.ts';

const master = (): GameState => startedCampaign();
const withRooms = (state: GameState): GameState => ({
  ...state,
  maps: { ...state.maps, ...Object.fromEntries(BAT_CAVE_ROOMS.map((room) => [room.id, room])) },
});

const ESTIMATE_MILLISECONDS = 120_000;

const estimate = (state: GameState, map: string) =>
  estimateDifficulty(
    state,
    { map, characters: Object.keys(state.characters), monsters: [] },
    seededRandom(7),
    SIMULATED_FIGHTS,
  );

describe('the Cova dels Ratpenats (Content 3.2)', () => {
  it('is one cave map whose four rooms are all reachable from the mouth, and leads only to the Mare’s chamber', () => {
    const state = master();
    expect(state.places.place_bat_cave?.maps).toEqual(['map_bat_cave']);
    const cave = state.maps.map_bat_cave;
    if (!cave) {
      throw new Error('no cave');
    }
    expect(cave.style).toBe('cave');
    expect(cave.exits.map((exit) => exit.to)).toEqual(['map_bat_mother', null]);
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
        const open = canWalk(terrainAt(cave, next)) || terrainAt(cave, next) === 'water';
        if (open && !reached.has(tileKey(next))) {
          reached.add(tileKey(next));
          queue.push(next);
        }
      }
    }
    const things = [
      ...cave.foes.map((foe) => foe.tile),
      ...cave.people.map((person) => person.tile),
      ...cave.secrets.filter((each) => each.kind === 'chest').map((each) => each.tile),
    ];
    expect(things.every((tile) => reached.has(tileKey(tile)))).toBe(true);
  });

  it(
    'grows harder room by room towards the mother spider in the nest',
    () => {
      const state = withRooms(master());
      const upper = estimate(state, 'map_bat_cave_upper');
      const lower = estimate(state, 'map_bat_cave_lower');
      expect(upper?.healthLost ?? 1).toBeLessThan(lower?.healthLost ?? 0);
      expect(lower?.rating).not.toBe('easy');
      expect(estimate(state, 'map_bat_cave_nest')?.rating).toBe('hard');
    },
    ESTIMATE_MILLISECONDS,
  );

  it('hides stone spiders, and a chest with a sure-footed green passive', () => {
    const state = master();
    const hidden = (state.maps.map_bat_cave?.foes ?? []).filter((foe) => foe.hidden !== undefined);
    expect(hidden.every((foe) => foe.template === 'monster_stone_spider')).toBe(true);
    expect(hidden.length).toBeGreaterThanOrEqual(3);
    const chest = state.maps.map_bat_cave?.secrets.find((each) => each.kind === 'chest');
    expect(chest?.contents).toContainEqual({ kind: 'gem', gem: 'gem_passive_spider_legs' });
    const legs = state.gems.gem_passive_spider_legs;
    expect([legs?.type, legs?.rarity, legs?.stride]).toEqual(['playerPassive', 1, 'sureFooted']);
  });

  it('keeps a trapped miner whose note tells the master what he knows', () => {
    const miner = master().maps.map_bat_cave?.people[0];
    expect(miner?.name).toContain('miner');
    expect(miner?.note).toContain('mare');
  });
});
