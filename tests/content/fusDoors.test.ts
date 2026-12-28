import { describe, expect, it } from 'vitest';
import { canStand, type Tile, tileKey } from '../../src/core/map/battleMap.ts';
import { startedCampaign } from './startingParty.ts';

const STEPS: readonly Tile[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function reachedWest(room: (tile: Tile) => boolean, west: number): boolean {
  const state = startedCampaign();
  const vein = state.maps.map_blue_vein;
  const fus = vein?.foes.find(
    (foe) => foe.template === 'monster_quartz_guardian' && room(foe.tile),
  );
  const size = state.monsters.monster_quartz_guardian?.size ?? 1;
  if (!vein || !fus) {
    throw new Error('no Fus');
  }
  expect(size).toBe(2);
  const seen = new Set([tileKey(fus.tile)]);
  const queue: Tile[] = [fus.tile];
  for (let tile = queue.shift(); tile; tile = queue.shift()) {
    for (const step of STEPS) {
      const next = { x: tile.x + step.x, y: tile.y + step.y };
      if (!seen.has(tileKey(next)) && canStand(vein, next, size, 'walking')) {
        seen.add(tileKey(next));
        queue.push(next);
      }
    }
  }
  return [...seen].some((key) => Number(key.split(',')[0]) < west);
}

describe('the rooms of the Vena Blava that hold a Fus (answer 778 A)', () => {
  it('give the quartz room a door wide enough for its Fus to come out after the party', () => {
    expect(reachedWest((tile) => tile.y < 8, 17)).toBe(true);
  });

  it('give the side room a way wide enough for its Fus to come out after the party', () => {
    expect(reachedWest((tile) => tile.y >= 8 && tile.y < 16, 20)).toBe(true);
  });
});
