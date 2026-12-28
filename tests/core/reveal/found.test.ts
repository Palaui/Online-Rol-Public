import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { isRevealed } from '../../../src/core/reveal/reveal.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });
const STONE_SKIN = 'gem_passive_stone_skin';
const LONG_BOW = 'weapon_long_bow';

describe('what the party finds goes into the book (Mechanics 1.3)', () => {
  it('reveals a gem or weapon as soon as a character of the campaign has it', () => {
    const before = master();
    expect(isRevealed(before, 'gem', STONE_SKIN)).toBe(false);
    expect(isRevealed(before, 'weapon', LONG_BOW)).toBe(false);
    const given = play(before, {
      type: 'giveLoot',
      character: SAMPLE_CHARACTER,
      pieces: [
        { kind: 'gem', gem: STONE_SKIN },
        { kind: 'weapon', weapon: LONG_BOW, gems: [] },
      ],
    });
    expect(given.revealed.gem).toContain(STONE_SKIN);
    expect(given.revealed.weapon).toContain(LONG_BOW);
  });

  it('reveals the monsters the party fights, but not one hiding or met only exploring', () => {
    const exploring = play(arena(), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [],
      exploring: true,
    });
    expect(exploring.revealed.monster).toEqual([]);
    const fighting = play(arena(), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
      exploring: false,
    });
    expect(fighting.revealed.monster).toEqual(['wolf']);
  });
});
