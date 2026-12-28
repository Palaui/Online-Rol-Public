import { describe, expect, it } from 'vitest';
import { mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const place = (x: number, y: number, template: string | null = 'wolf'): Action => ({
  type: 'placeFoe',
  map: 'field',
  tile: { x, y },
  template,
});

describe('foes placed on a battle map (Mechanics 6.2)', () => {
  it('are placed, turned by placing again, and taken away', () => {
    let state = play(arena(), place(3, 2));
    expect(state.maps.field?.foes).toEqual([
      { template: 'wolf', tile: { x: 3, y: 2 }, facing: 'left' },
    ]);
    state = play(state, place(3, 2));
    expect(state.maps.field?.foes[0]?.facing).toBe('up');
    expect(play(state, place(3, 2, null)).maps.field?.foes).toEqual([]);
    expect(play(arena(), place(1, 1, 'dragon'))).toEqual(arena());
  });

  it('start every fight on that map where they stand and facing their way', () => {
    const state = play(arena(), place(3, 2), place(3, 2), place(4, 4), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    });
    const foes = state.fight?.fighters.filter((each) => each.side === 'foes') ?? [];
    expect(foes.map((each) => [each.name, each.tile, each.facing])).toEqual([
      ['Llop 1', { x: 3, y: 2 }, 'up'],
      ['Llop 2', { x: 4, y: 4 }, 'left'],
      ['Llop 3', { x: 5, y: 0 }, 'left'],
    ]);
  });

  it('travel in the map text, and older saves have none', () => {
    const state = play(arena(), place(3, 2));
    const map = state.maps.field;
    const read = map ? readMapText(mapToText(map)) : 'bad_text';
    expect(typeof read === 'object' && read.foes).toEqual(map?.foes);
    const old = testCampaign();
    const maps = Object.fromEntries(
      Object.entries(arena().maps).map(([id, { foes: _, ...rest }]) => [id, rest]),
    );
    expect(
      restoreState(JSON.stringify({ version: 26, state: { ...old, maps } }))?.maps.field?.foes,
    ).toEqual([]);
  });
});
