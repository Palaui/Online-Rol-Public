import { describe, expect, it } from 'vitest';
import { terrainAt } from '../../../src/core/map/battleMap.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { propAt } from '../../../src/core/map/props.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const field = (state: GameState) => {
  const map = state.maps.field;
  if (!map) {
    throw new Error('no field');
  }
  return map;
};

describe('props on battle maps (Mechanics 6.2)', () => {
  it('stand on a wall, so a barrel blocks the way, and taking it away leaves floor', () => {
    const barrel = play(arena(), {
      type: 'placeProp',
      map: 'field',
      tile: { x: 3, y: 3 },
      kind: 'barrel',
    });
    expect(terrainAt(field(barrel), { x: 3, y: 3 })).toBe('wall');
    expect(propAt(field(barrel), { x: 3, y: 3 })?.kind).toBe('barrel');
    const gone = play(barrel, {
      type: 'placeProp',
      map: 'field',
      tile: { x: 3, y: 3 },
      kind: null,
    });
    expect(propAt(field(gone), { x: 3, y: 3 })).toBeUndefined();
    expect(terrainAt(field(gone), { x: 3, y: 3 })).toBe('floor');
  });

  it('lie flat on walkable ground, and go when the ground under them changes', () => {
    const rug = play(arena(), {
      type: 'placeProp',
      map: 'field',
      tile: { x: 2, y: 2 },
      kind: 'rug',
    });
    expect(terrainAt(field(rug), { x: 2, y: 2 })).toBe('floor');
    const walled = play(rug, {
      type: 'paintTile',
      map: 'field',
      tile: { x: 2, y: 2 },
      terrain: 'wall',
    });
    expect(propAt(field(walled), { x: 2, y: 2 })).toBeUndefined();
  });

  it('never cover someone standing there', () => {
    const state = play(arena(), {
      type: 'placePerson',
      map: 'field',
      tile: { x: 4, y: 2 },
      name: 'Pere',
    });
    const tried = play(state, {
      type: 'placeProp',
      map: 'field',
      tile: { x: 4, y: 2 },
      kind: 'crate',
    });
    expect(tried).toBe(state);
  });

  it('travel in the map JSON and the save, and a prop that does not fit its ground is dropped', () => {
    const state = play(
      arena(),
      { type: 'placeProp', map: 'field', tile: { x: 1, y: 1 }, kind: 'well' },
      { type: 'placeProp', map: 'field', tile: { x: 2, y: 1 }, kind: 'path' },
    );
    const map = field(state);
    const read = readMapText(mapToText(map));
    expect(typeof read !== 'string' && mapFromText('copy', read).props).toEqual(map.props);
    expect(restoreState(serializeState(state))?.maps.field?.props).toEqual(map.props);
    const misfit = readMapText(
      JSON.stringify({
        name: 'Prat',
        rows: ['.....', '.....', '.....', '.....', '.....'],
        props: [{ kind: 'barrel', tile: { x: 1, y: 1 } }],
      }),
    );
    expect(typeof misfit !== 'string' && mapFromText('p', misfit).props).toEqual([]);
  });
});
