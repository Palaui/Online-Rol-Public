import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { type DecorPiece, decorOf, isDecorPiece } from '../../../src/core/map/decor.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { actionShapeFits } from '../../../src/core/online/actionShape.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const TABLE: DecorPiece = {
  id: 'decor_1',
  piece: 'tavern-dining-table-7',
  centreX: 3.4,
  centreY: 2.75,
  angle: 6,
  scale: 1.05,
  flip: false,
  layer: 'object',
};

function withMap(): { state: GameState; map: string } {
  const sample = sampleCampaign();
  const map = 'map_forest_clearing';
  const clearing = sample.maps[map];
  if (!clearing) {
    throw new Error('no map');
  }
  const { decor: _, ...bare } = clearing;
  const state = { ...sample, maps: { ...sample.maps, [map]: bare }, profile: 'master' as const };
  return { state, map };
}

describe('free decor on maps (Mechanics 6.2)', () => {
  it('places, moves, stacks and removes pieces anywhere, at any size and turn', () => {
    const { state, map } = withMap();
    const placed = reduce(state, { type: 'saveDecor', map, decor: TABLE });
    expect(placed.maps[map] && decorOf(placed.maps[map])).toEqual([TABLE]);
    const second = { ...TABLE, id: 'decor_2', piece: 'food-cup-1', scale: 1 };
    const both = reduce(placed, { type: 'saveDecor', map, decor: second });
    const moved = reduce(both, { type: 'saveDecor', map, decor: { ...TABLE, centreX: 5.25 } });
    expect(moved.maps[map]?.decor?.map((each) => each.centreX)).toEqual([5.25, 3.4]);
    const lowered = reduce(moved, { type: 'stackDecor', map, decor: 'decor_2', up: false });
    expect(lowered.maps[map]?.decor?.map((each) => each.id)).toEqual(['decor_2', 'decor_1']);
    const gone = reduce(lowered, { type: 'removeDecor', map, decor: 'decor_1' });
    expect(gone.maps[map]?.decor?.map((each) => each.id)).toEqual(['decor_2']);
  });

  it('refuses broken pieces and players', () => {
    const { state, map } = withMap();
    const huge = reduce(state, { type: 'saveDecor', map, decor: { ...TABLE, scale: 9 } });
    expect(huge).toBe(state);
    const odd = reduce(state, { type: 'saveDecor', map, decor: { ...TABLE, piece: '../x' } });
    expect(odd).toBe(state);
    const player = reduce(
      { ...state, profile: 'player' },
      { type: 'saveDecor', map, decor: TABLE },
    );
    expect(player.maps[map]?.decor).toBeUndefined();
    expect(isDecorPiece(TABLE)).toBe(true);
  });

  it('travels to the server, through the map JSON and through a save', () => {
    const { state, map } = withMap();
    expect(actionShapeFits({ type: 'saveDecor', map, decor: TABLE })).toBe(true);
    const placed = reduce(state, { type: 'saveDecor', map, decor: TABLE });
    const shown = placed.maps[map];
    if (!shown) {
      throw new Error('no map');
    }
    const text = readMapText(mapToText(shown));
    expect(typeof text === 'object' && mapFromText(shown.id, text).decor).toEqual([TABLE]);
    const restored = restoreState(serializeState(placed));
    expect(restored && 'maps' in restored ? restored.maps[map]?.decor : null).toEqual([TABLE]);
  });
});
