import { describe, expect, it } from 'vitest';
import { exploringBeside } from '../../../src/core/fight/reach.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

describe('standing beside someone while exploring (Mechanics 4.8)', () => {
  it('counts the tiles around, only while exploring and standing', () => {
    const exploring = play(arena(), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [],
      exploring: true,
    });
    const tile = exploring.fight?.fighters[0]?.tile ?? { x: 0, y: 0 };
    const beside = { x: tile.x + 1, y: tile.y + 1 };
    expect(exploringBeside(exploring, HERO, beside, 1)).toBe(true);
    expect(exploringBeside(exploring, HERO, { x: tile.x + 3, y: tile.y }, 1)).toBe(false);
    expect(exploringBeside(arena(), HERO, beside, 1)).toBe(false);
    const fighting = play(arena(), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [],
    });
    expect(exploringBeside(fighting, HERO, beside, 1)).toBe(false);
  });
});
