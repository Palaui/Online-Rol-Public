import { describe, expect, it } from 'vitest';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';

const room = (id: string) =>
  mapFromText(id, { name: id, rows: ['......', '......', '......', '......', '......'] });

function floors(): GameState {
  const base = arena();
  return { ...base, maps: { ...base.maps, ground: room('ground'), upstairs: room('upstairs') } };
}

describe('a floor above another (Mechanics 6.2)', () => {
  it('names the map below and where it lies under, written in the JSON', () => {
    const state = reduce(floors(), {
      type: 'setBelow',
      map: 'upstairs',
      below: { map: 'ground', x: 2, y: 1 },
    });
    expect(state.maps.upstairs?.below).toEqual({ map: 'ground', x: 2, y: 1 });
    const written = readMapText(mapToText(state.maps.upstairs ?? room('upstairs')));
    expect(typeof written !== 'string' && written.below).toEqual({ map: 'ground', x: 2, y: 1 });
    expect(
      reduce(state, { type: 'setBelow', map: 'upstairs', below: null }).maps.upstairs?.below,
    ).toBeUndefined();
  });

  it('refuses itself, a missing map, a player, a place too far or before the start', () => {
    const state = floors();
    const tries = [
      { map: 'upstairs', x: 0, y: 0 },
      { map: 'cellar', x: 0, y: 0 },
      { map: 'ground', x: 0.5, y: 0 },
      { map: 'ground', x: 99, y: 0 },
      { map: 'ground', x: -1, y: 0 },
    ];
    for (const below of tries) {
      expect(reduce(state, { type: 'setBelow', map: 'upstairs', below })).toBe(state);
    }
    expect(
      reduce(
        { ...state, profile: 'player' },
        { type: 'setBelow', map: 'upstairs', below: { map: 'ground', x: 0, y: 0 } },
      ),
    ).toEqual({ ...state, profile: 'player' });
  });
});

describe('a floor above another online (Mechanics 6.2)', () => {
  it('fits what the server takes, with no negative squares', async () => {
    const { actionShapeFits } = await import('../../../src/core/online/actionShape.ts');
    const fits = (x: number) =>
      actionShapeFits({ type: 'setBelow', map: 'upstairs', below: { map: 'ground', x, y: 3 } });
    expect(fits(0)).toBe(true);
    expect(fits(-1)).toBe(false);
  });
});
