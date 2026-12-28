import { describe, expect, it } from 'vitest';
import { reduce } from '../../../src/core/state/reduce.ts';
import { withRiverFrom } from '../../../src/core/world/rivers.ts';
import {
  isLand,
  isWater,
  readWorldText,
  worldFromText,
  worldTerrainAt,
} from '../../../src/core/world/worldMap.ts';
import { testCampaign } from '../state/testCampaign.ts';

function edgeOfTheKnown() {
  const row = Array.from({ length: 16 }, (_, x) => (x >= 11 ? '?' : x <= 3 ? '^' : '.')).join('');
  const rows = Array.from({ length: 16 }, (_, y) => (y === 0 || y === 15 ? '?'.repeat(16) : row));
  return worldFromText({ name: 'Boira', rows });
}

describe('fog (Mechanics 6.5)', () => {
  it('is written as ? and is neither land nor water', () => {
    const world = edgeOfTheKnown();
    expect(
      readWorldText(JSON.stringify({ name: 'Boira', rows: world.tiles.match(/.{16}/g) })),
    ).not.toBeTypeOf('string');
    expect(worldTerrainAt(world, { x: 12, y: 3 })).toBe('fog');
    expect(isLand('fog')).toBe(false);
    expect(isWater('fog')).toBe(false);
  });

  it('takes no places', () => {
    const state = { ...testCampaign(), profile: 'master' as const, world: edgeOfTheKnown() };
    const draft = {
      name: 'Enlloc',
      kind: 'camp' as const,
      description: '',
      notes: '',
      discovered: true,
    };
    expect(reduce(state, { type: 'addPlace', tile: { x: 12, y: 3 }, place: draft }).places).toEqual(
      {},
    );
  });

  it('swallows rivers that run into it, as the sea does', () => {
    const world = edgeOfTheKnown();
    const river = withRiverFrom(world, { x: 9, y: 7 }).rivers[0];
    const last = river?.cells[river.cells.length - 1];
    expect(last && worldTerrainAt(world, last)).toBe('fog');
    expect(withRiverFrom(world, { x: 12, y: 7 })).toBe(world);
  });
});
