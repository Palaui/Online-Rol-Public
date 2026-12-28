import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { emptyMap } from '../../../src/core/map/battleMap.ts';
import { floorAt, usedFloors, withFloor } from '../../../src/core/map/floors.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { readWorld, worldOf, writtenWorld } from '../../../src/core/online/worldFile.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

describe('floor zones (Mechanics 6.2)', () => {
  it('paints a material per square and forgets them when all are plain again', () => {
    const map = emptyMap('map_test', 'Prova', 5, 5);
    const mossy = withFloor(withFloor(map, { x: 1, y: 1 }, 'moss'), { x: 2, y: 1 }, 'boards');
    expect(floorAt(mossy, { x: 1, y: 1 })).toBe('moss');
    expect(floorAt(mossy, { x: 0, y: 0 })).toBe('plain');
    expect(usedFloors(mossy).sort()).toEqual(['boards', 'moss']);
    const plain = withFloor(withFloor(mossy, { x: 1, y: 1 }, 'plain'), { x: 2, y: 1 }, 'plain');
    expect(plain.floors).toBeUndefined();
  });

  it('keeps floors in the map JSON, the world file and the master’s hands only', () => {
    const sample = sampleCampaign();
    const id = 'map_forest_clearing';
    const clearing = sample.maps[id];
    if (!clearing) {
      throw new Error('no map');
    }
    const { floors: _, ...bare } = clearing;
    const state = { ...sample, maps: { ...sample.maps, [id]: bare }, profile: 'master' as const };
    const painted = reduce(state, {
      type: 'paintFloor',
      map: id,
      tile: { x: 2, y: 2 },
      material: 'dirt',
    });
    const map = painted.maps[id];
    expect(map && floorAt(map, { x: 2, y: 2 })).toBe('dirt');
    const text = map && readMapText(mapToText(map));
    expect(typeof text === 'object' && mapFromText(id, text).floors).toBe(map?.floors);
    const world = readWorld(JSON.parse(JSON.stringify(writtenWorld(worldOf(painted)))));
    expect(world.maps[id]?.floors).toBe(map?.floors);
    const player = reduce(
      { ...state, profile: 'player' },
      { type: 'paintFloor', map: id, tile: { x: 2, y: 2 }, material: 'dirt' },
    );
    expect(player.maps[id]?.floors).toBeUndefined();
  });
});
