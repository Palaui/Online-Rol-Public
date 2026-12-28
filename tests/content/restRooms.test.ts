import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { canWalk, inRestRoom, terrainAt } from '../../src/core/map/battleMap.ts';

const DUNGEONS = ['map_black_spring', 'map_bat_cave', 'map_old_mine', 'map_blue_vein'];

describe('the dungeons’ rest rooms (Marc, after the videogame playtest)', () => {
  it('give every dungeon a walkable rest room with a campfire, bedrolls and no foe in it', () => {
    const state = sampleCampaign();
    for (const id of DUNGEONS) {
      const map = state.maps[id];
      const room = map?.rest;
      expect(room, id).toBeDefined();
      if (!map || !room) {
        continue;
      }
      const inside = (map.props ?? []).filter((prop) => inRestRoom(map, prop.tile));
      expect(inside.map((prop) => prop.kind).sort(), id).toEqual(['campfire', 'rug', 'rug']);
      expect(
        map.foes.filter((foe) => inRestRoom(map, foe.tile)),
        id,
      ).toEqual([]);
      for (let y = room.y; y < room.y + room.height; y += 1) {
        for (let x = room.x; x < room.x + room.width; x += 1) {
          expect(canWalk(terrainAt(map, { x, y })), `${id} ${x},${y}`).toBe(true);
        }
      }
    }
  });

  it('keeps a plain ration in the first dungeon’s rest room', () => {
    const spring = sampleCampaign().maps.map_black_spring;
    const chest = spring?.secrets.find(
      (secret) => secret.kind === 'chest' && spring && inRestRoom(spring, secret.tile),
    );
    expect(chest?.contents).toEqual([{ kind: 'gem', gem: 'gem_food_ration' }]);
  });
});
