import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { partySees } from '../../../src/core/fight/partySight.ts';
import { isExplored, sightFrom, withExplored } from '../../../src/core/map/fog.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const room = mapFromText('room', {
  name: 'Room',
  style: 'cave',
  rows: ['.....#.....', '.....#.....', '...........'],
});

describe('fog in indoor maps (Mechanics 6.4)', () => {
  it('sees around the party but not through walls, and remembers what it saw', () => {
    if ('problem' in room) {
      throw new Error('bad map');
    }
    const seen = sightFrom(room, [{ x: 0, y: 0 }]);
    expect(seen.has(4)).toBe(true);
    expect(seen.has(6)).toBe(false);
    const explored = withExplored(room, seen);
    expect(isExplored(explored, { x: 4, y: 0 })).toBe(true);
    expect(isExplored(explored, { x: 6, y: 0 })).toBe(false);
    expect(withExplored(explored, seen)).toBe(explored);
  });

  it('records the cave as the party explores it, but not an open meadow', () => {
    const start = (map: string): GameState =>
      reduce(
        { ...sampleCampaign(), profile: 'master' },
        {
          type: 'startFight',
          map,
          characters: ['character_nil'],
          monsters: [],
          exploring: true,
        },
      );
    const cave = start('map_bat_cave');
    const map = cave.maps.map_bat_cave;
    expect(map && isExplored(map, { x: 1, y: 1 })).toBe(true);
    expect(map && isExplored(map, { x: 30, y: 20 })).toBe(false);
    const far = cave.fight?.fighters.find((each) => each.side === 'foes' && each.tile.x > 25);
    expect(cave.fight && far && partySees(cave, cave.fight, far)).toBe(false);
    expect(start('map_goat_meadow').maps.map_goat_meadow?.explored).toBeUndefined();
  });

  it('can be forgotten by the master only', () => {
    const master = reduce(
      { ...sampleCampaign(), profile: 'master' },
      {
        type: 'startFight',
        map: 'map_bat_cave',
        characters: ['character_nil'],
        monsters: [],
        exploring: true,
      },
    );
    const ended = reduce(master, { type: 'endFight', pieces: [], rolls: [] });
    expect(ended.maps.map_bat_cave?.explored).toBeDefined();
    const player = { ...ended, profile: 'player' as const };
    expect(reduce(player, { type: 'forgetMap', map: 'map_bat_cave' })).toBe(player);
    expect(
      reduce(ended, { type: 'forgetMap', map: 'map_bat_cave' }).maps.map_bat_cave?.explored,
    ).toBe(undefined);
  });
});
