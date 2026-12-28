import { describe, expect, it } from 'vitest';
import { foundBy, isSprung } from '../../../src/core/map/secrets.ts';
import { isRevealed } from '../../../src/core/reveal/reveal.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const LIBRARY = 'map_mill_library';
const SHELF = { x: 9, y: 4 };
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function reading(at: { x: number; y: number }): GameState {
  const state: GameState = { ...startedCampaign(), profile: 'master' };
  return play(
    state,
    {
      type: 'startFight',
      map: LIBRARY,
      characters: Object.keys(state.characters).slice(0, 1),
      monsters: [],
      exploring: true,
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: at, free: true },
  );
}

describe('books (Mechanics 6.6)', () => {
  it('shows the library book to everyone without finding it', () => {
    const library = startedCampaign().maps[LIBRARY];
    const book = library?.secrets.find((each) => each.kind === 'book');
    if (!library || !book) {
      throw new Error('no book');
    }
    expect(foundBy(library, book.id, 'anyone')).toBe(true);
    expect(book.teaches).toEqual({ family: 'family_monster_goats', upTo: 1 });
  });

  it('teaches the goats up to green to whoever reads it from beside it, once in the log', () => {
    const far = reading({ x: 5, y: 7 });
    expect(play(far, { type: 'useSecret', fighter: 'fighter_1', tile: SHELF })).toBe(far);
    const near = reading({ x: 9, y: 5 });
    const read = play(near, { type: 'useSecret', fighter: 'fighter_1', tile: SHELF });
    const goats = Object.values(read.monsters).filter(
      (monster) => monster.family === 'family_monster_goats',
    );
    expect(goats.length).toBeGreaterThan(0);
    for (const goat of goats) {
      expect(isRevealed(read, 'monster', goat.id)).toBe(goat.rarity <= 1);
    }
    const library = read.maps[LIBRARY];
    expect(library !== undefined && isSprung(library, 'secret_1')).toBe(true);
    expect(read.log.at(-1)?.kind).toBe('rumour_family');
    expect(read.log.at(-2)?.kind).toBe('book_read');
    const again = play(read, { type: 'useSecret', fighter: 'fighter_1', tile: SHELF });
    expect(again.revealed).toBe(read.revealed);
    expect(again.log.length).toBe(read.log.length);
  });

  it('lets the master choose what a book teaches, and only a family that exists', () => {
    const state: GameState = { ...startedCampaign(), profile: 'master' };
    const taught = play(state, {
      type: 'teachBook',
      map: LIBRARY,
      book: 'secret_1',
      lesson: { family: 'family_monster_wolves', upTo: 0 },
    });
    const lesson = (next: GameState) => next.maps[LIBRARY]?.secrets[0]?.teaches;
    expect(lesson(taught)?.upTo).toBe(0);
    const unknown = play(state, {
      type: 'teachBook',
      map: LIBRARY,
      book: 'secret_1',
      lesson: { family: 'family_nowhere', upTo: 0 },
    });
    expect(unknown).toBe(state);
    const plain = play(state, { type: 'teachBook', map: LIBRARY, book: 'secret_1', lesson: null });
    expect(lesson(plain)).toBeUndefined();
  });
});
