import { describe, expect, it } from 'vitest';
import { estimateDifficulty } from '../../../src/core/fight/difficulty.ts';
import { canWalk, terrainAt, tileKey } from '../../../src/core/map/battleMap.ts';
import { seededRandom } from '../../../src/core/random.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MAP = 'map_forest_clearing';
const WOLF = 'monster_grey_wolf';

const ESTIMATE_MILLISECONDS = 30_000;

describe('a party of four (Vision 1.1)', () => {
  const state = startedCampaign();
  const party = Object.keys(state.characters);

  it('has four characters in the sample campaign, all placed on free walkable tiles', () => {
    expect(party).toHaveLength(4);
    const fighting = reduce(state, {
      type: 'startFight',
      map: MAP,
      characters: party,
      monsters: [{ template: WOLF, count: 3 }],
    });
    const map = fighting.maps[MAP];
    const tiles = fighting.fight?.fighters.map((fighter) => fighter.tile) ?? [];
    expect(tiles).toHaveLength(7);
    expect(new Set(tiles.map(tileKey)).size).toBe(7);
    expect(tiles.every((tile) => map && canWalk(terrainAt(map, tile)))).toBe(true);
  });

  it(
    'finds fights harder as the pack grows, with the whole party in the count',
    () => {
      const rated = [2, 5, 9].map((count) =>
        estimateDifficulty(
          state,
          { map: MAP, characters: party, monsters: [{ template: WOLF, count }] },
          seededRandom(11),
          16,
        ),
      );
      expect(rated.map((each) => each?.partySize)).toEqual([4, 4, 4]);
      const wins = rated.map((each) => each?.winRate ?? 0);
      expect(wins[0]).toBeGreaterThanOrEqual(wins[1] ?? 0);
      expect(wins[1]).toBeGreaterThan(wins[2] ?? 0);
      expect(rated[2]?.rating).toBe('deadly');
    },
    ESTIMATE_MILLISECONDS,
  );
});
