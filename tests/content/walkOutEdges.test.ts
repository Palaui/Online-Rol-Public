import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { canWalk, terrainAt } from '../../src/core/map/battleMap.ts';
import { reduce } from '../../src/core/state/reduce.ts';

const state = sampleCampaign();

describe('walking out of a place (Marc: «haurien de ser com les escales»)', () => {
  it('puts a way out on every open edge of a place’s map, and no signpost in the middle', () => {
    for (const place of Object.values(state.places)) {
      const map = place.maps[0] ? state.maps[place.maps[0]] : undefined;
      if (!map) {
        continue;
      }
      const onEdge = (x: number, y: number) =>
        x === 0 || y === 0 || x === map.width - 1 || y === map.height - 1;
      const openEdge =
        map.exits.length > 0 &&
        Array.from({ length: map.width * map.height }, (_, index) => ({
          x: index % map.width,
          y: Math.floor(index / map.width),
        })).some((tile) => onEdge(tile.x, tile.y) && canWalk(terrainAt(map, tile)));
      const outs = map.exits.filter((exit) => exit.to === null);
      expect(outs.length, map.id).toBeGreaterThan(0);
      if (
        openEdge &&
        !map.exits.some((exit) => exit.to !== null && onEdge(exit.tile.x, exit.tile.y))
      ) {
        expect(
          outs.every((exit) => onEdge(exit.tile.x, exit.tile.y)),
          map.id,
        ).toBe(true);
      }
    }
  });

  it('brings the party in by the road', () => {
    const started = reduce(
      { ...state, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_goat_meadow',
        characters: Object.keys(state.characters),
        monsters: [],
        exploring: true,
      },
    );
    for (const fighter of started.fight?.fighters.filter((each) => each.side === 'party') ?? []) {
      expect(fighter.tile.x).toBeLessThanOrEqual(3);
    }
  });
});
