import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { canWalk, terrainAt } from '../../src/core/map/battleMap.ts';
import { inSight } from '../../src/core/map/pathing.ts';
import { controllingLevers, threadRoute } from '../../src/core/map/traps.ts';

const state = sampleCampaign();
const DUNGEONS = ['map_bat_cave', 'map_old_mine', 'map_black_spring', 'map_blue_vein'];

describe('the trap corridors of the dungeons (Concept Traps, answer 505 A)', () => {
  it('put traps in every dungeon, on the floor of a passage', () => {
    for (const id of DUNGEONS) {
      const map = state.maps[id];
      const traps = map?.secrets.filter((secret) => secret.kind === 'trap') ?? [];
      expect(traps.length, id).toBeGreaterThanOrEqual(2);
      for (const trap of traps) {
        expect(map && canWalk(terrainAt(map, trap.tile)), id).toBe(true);
      }
    }
  });

  it('give every lever-trap a lever the thread leads to, and every delicate one a place to shoot from', () => {
    for (const map of DUNGEONS.flatMap((id) => state.maps[id] ?? [])) {
      for (const trap of map.secrets.filter((secret) => secret.kind === 'trap')) {
        if (trap.disarm === 'lever') {
          const [lever] = controllingLevers(map, trap);
          expect(lever, map.id).toBeDefined();
          expect(lever && threadRoute(map, trap.tile, lever.tile).length, map.id).toBeGreaterThan(
            3,
          );
        }
        if (trap.disarm === 'shot') {
          const spots = [];
          for (let y = 0; y < map.height; y += 1) {
            for (let x = 0; x < map.width; x += 1) {
              const far = Math.max(Math.abs(x - trap.tile.x), Math.abs(y - trap.tile.y)) >= 2;
              if (far && canWalk(terrainAt(map, { x, y })) && inSight(map, { x, y }, trap.tile)) {
                spots.push({ x, y });
              }
            }
          }
          expect(spots.length, map.id).toBeGreaterThan(0);
        }
      }
    }
  });
});
