import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { createBrush } from '../../../src/core/map/brush.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import {
  brushTiles,
  emptyWorld,
  readWorldText,
  withWorldTerrain,
  worldTerrainAt,
  worldToText,
} from '../../../src/core/world/worldMap.ts';
import { worldShown } from '../../../src/core/world/worldView.ts';
import { testCampaign } from '../state/testCampaign.ts';

const master = (): GameState => ({ ...testCampaign(), profile: 'master' });

describe('world map (Mechanics 6.5)', () => {
  it('paints with a round brush and leaves the world alone off its edges', () => {
    expect(brushTiles({ x: 5, y: 5 }, 1)).toEqual([{ x: 5, y: 5 }]);
    expect(brushTiles({ x: 5, y: 5 }, 2)).toHaveLength(9);
    const world = emptyWorld('Món', 16, 16);
    const painted = withWorldTerrain(world, brushTiles({ x: 0, y: 0 }, 2), 'forest');
    expect(worldTerrainAt(painted, { x: 1, y: 1 })).toBe('forest');
    expect(worldTerrainAt(painted, { x: 2, y: 0 })).toBe('sea');
    expect(withWorldTerrain(world, [{ x: -1, y: 0 }], 'forest')).toBe(world);
  });

  it('is painted and imported only by the master', () => {
    const paint = { type: 'paintWorld', tiles: [{ x: 3, y: 3 }], terrain: 'desert' } as const;
    expect(worldTerrainAt(reduce(master(), paint).world, { x: 3, y: 3 })).toBe('desert');
    const player = testCampaign();
    expect(reduce(player, paint)).toBe(player);
    const read = readWorldText(worldToText(sampleCampaign().world));
    expect(typeof read).toBe('object');
    if (typeof read === 'object') {
      expect(reduce(master(), { type: 'importWorld', text: read }).world).toEqual(
        sampleCampaign().world,
      );
    }
  });

  it('refuses world text that is broken, too small or with unknown terrain', () => {
    const rows = (row: string, count: number) => Array.from({ length: count }, () => row);
    expect(readWorldText('nope')).toBe('bad_text');
    expect(readWorldText(JSON.stringify({ name: 'Món', rows: rows('~~~', 3) }))).toBe(
      'size_out_of_range',
    );
    expect(readWorldText(JSON.stringify({ name: 'Món', rows: rows('x'.repeat(16), 16) }))).toBe(
      'unknown_terrain',
    );
    expect(readWorldText(JSON.stringify({ name: ' ', rows: rows('~'.repeat(16), 16) }))).toBe(
      'name_missing',
    );
  });

  it('is shown when opened, and under the sheet when no other page is open', () => {
    const brush = createBrush();
    const open = reduce(master(), { type: 'viewWorld', open: true });
    expect(worldShown(open, brush.get())).toBe(true);
    expect(worldShown(master(), brush.get())).toBe(true);
    expect(worldShown(master(), { ...brush.get(), page: 'book' })).toBe(false);
    const player = { ...testCampaign(), profile: 'player' as const };
    expect(worldShown(player, { ...brush.get(), page: 'book' })).toBe(false);
    brush.set({ playerView: 'world', page: 'book' });
    expect(worldShown(player, brush.get())).toBe(true);
  });

  it('starts as an empty sea in saves from before it', () => {
    const { world: _, viewingWorld: __, ...old } = testCampaign();
    const restored = restoreState(JSON.stringify({ version: 17, state: old }));
    expect(restored?.world).toEqual(emptyWorld('Món', 48, 32));
    expect(restored?.viewingWorld).toBe(false);
  });
});
