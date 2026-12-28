import { describe, expect, it } from 'vitest';
import { createBrush } from '../../src/core/map/brush.ts';
import { withFound, withSprung } from '../../src/core/map/secrets.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { createStore } from '../../src/core/state/store.ts';
import { stepTile, stepToward } from '../../src/ui/stepping.ts';
import { arena } from '../core/fight/arena.ts';
import { HERO } from '../core/state/testCampaign.ts';

function exploring() {
  const started = [
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [],
      exploring: true,
    } as const,
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 2 }, free: true } as const,
  ].reduce(reduce, { ...arena(), viewingMap: 'field' });
  return { store: createStore(started), brush: createBrush() };
}

const root = {} as HTMLElement;
const hero = (store: ReturnType<typeof createStore>) => store.getState().fight?.fighters[0];

describe('walking with the joystick or the keys (answers 496 B and 498 A)', () => {
  it('goes one tile in one of four directions', () => {
    expect(stepTile({ x: 3, y: 3 }, 'up')).toEqual({ x: 3, y: 2 });
    expect(stepTile({ x: 3, y: 3 }, 'left')).toEqual({ x: 2, y: 3 });
  });

  it('steps the character the player moves, and only turns them at the edge', () => {
    const { store, brush } = exploring();
    expect(stepToward(root, store, brush, 'right')).toBe('moved');
    expect(hero(store)?.tile).toEqual({ x: 1, y: 2 });
    store.dispatch({ type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 2 }, free: true });
    expect(stepToward(root, store, brush, 'left')).toBe('blocked');
    expect(hero(store)?.tile).toEqual({ x: 0, y: 2 });
    expect(hero(store)?.facing).toBe('left');
  });

  it('stops a held walk when a trap hurts the walker', () => {
    const { store, brush } = exploring();
    const field = store.getState().maps.field;
    if (!field) {
      throw new Error('no field');
    }
    const trapped = {
      ...field,
      secrets: [
        {
          id: 'secret_1',
          kind: 'trap' as const,
          tile: { x: 1, y: 2 },
          difficulty: 30,
          damage: 9,
          size: 0,
          links: [],
          contents: [],
        },
      ],
    };
    const trappedStore = createStore({ ...store.getState(), maps: { field: trapped } });
    expect(stepToward(root, trappedStore, brush, 'right')).toBe('stopped');
  });

  it('walks over a mark on the floor once it has been read (playtest: the Gravat closed the cave)', () => {
    const { store, brush } = exploring();
    const field = store.getState().maps.field;
    if (!field) {
      throw new Error('no field');
    }
    const marked = {
      ...field,
      secrets: [
        {
          id: 'secret_1',
          kind: 'mark' as const,
          tile: { x: 1, y: 2 },
          difficulty: 1,
          damage: 0,
          size: 0,
          links: [],
          contents: [],
        },
      ],
    };
    const read = withSprung(withFound(marked, 'secret_1', HERO), 'secret_1');
    const readStore = createStore({ ...store.getState(), maps: { field: read } });
    expect(stepToward(root, readStore, brush, 'right')).toBe('moved');
    expect(hero(readStore)?.tile).toEqual({ x: 1, y: 2 });
  });
});
