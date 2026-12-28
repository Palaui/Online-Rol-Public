import { describe, expect, it } from 'vitest';
import { healthOf } from '../../../src/core/character/health.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const end: Action = { type: 'endFight', pieces: [], rolls: [] };

const MATE = 'mate';

function withMate(state: GameState): GameState {
  const hero = state.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return { ...state, characters: { ...state.characters, [MATE]: { ...hero, id: MATE } } };
}

function fallenHero(foesDown: boolean, mateStanding = true): GameState {
  const fighting = play(withMate(arena()), {
    type: 'startFight',
    map: 'field',
    characters: mateStanding ? [HERO, MATE] : [HERO],
    monsters: [{ template: 'wolf', count: 1 }],
  });
  const hero = fighting.characters[HERO];
  const fight = fighting.fight;
  if (!hero || !fight) {
    throw new Error('no fight');
  }
  return {
    ...fighting,
    characters: {
      ...fighting.characters,
      [HERO]: { ...hero, wounds: healthOf(fighting, hero).most },
    },
    fight: {
      ...fight,
      fighters: fight.fighters.map((fighter) =>
        fighter.side === 'party' || !foesDown ? fighter : { ...fighter, wounds: 99 },
      ),
    },
  };
}

const lifeOf = (state: GameState) => {
  const hero = state.characters[HERO];
  return hero ? healthOf(state, hero).current : -1;
};

describe('the fallen when a fight ends (answers 629 B and 634)', () => {
  it('stand up with 1 life once the fight is over', () => {
    const won = fallenHero(true);
    expect(lifeOf(won)).toBe(0);
    expect(lifeOf(play(won, end))).toBe(1);
  });

  it('stay down when the whole party fell, which the wipe handles', () => {
    expect(lifeOf(play(fallenHero(false, false), end))).toBe(0);
  });
});
