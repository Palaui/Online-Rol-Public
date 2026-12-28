import { describe, expect, it } from 'vitest';
import { charactersToBuild } from '../../../src/core/character/creation.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

function campaign(mode: GameState['playMode'], profile: GameState['profile']): GameState {
  const base = testCampaign();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return {
    ...base,
    playMode: mode,
    profile,
    selected: 'mine',
    characters: {
      mine: { ...hero, id: 'mine', player: 'palaui', creating: true },
      spare: { ...hero, id: 'spare', creating: true },
      done: { ...hero, id: 'done', player: 'nil' },
    },
  };
}

const ids = (state: GameState, seat?: Parameters<typeof charactersToBuild>[1]) =>
  charactersToBuild(state, seat).map((character) => character.id);

describe('who sees the character creator', () => {
  it('lets the master build only the characters nobody plays in the videogame (answer 877 A)', () => {
    const state = campaign('videogame', 'master');
    expect(ids(state, { login: 'master', role: 'master' })).toEqual(['spare']);
  });

  it('lets a player build their own, and in the videogame the spare ones too (answer 877 A)', () => {
    const state = campaign('videogame', 'player');
    expect(ids(state, { login: 'palaui', role: 'player' })).toEqual(['mine', 'spare']);
    const table = campaign('role', 'player');
    expect(ids(table, { login: 'palaui', role: 'player' })).toEqual(['mine']);
  });

  it('never opens the creator for the master at a server table: spare ones wait for a player', () => {
    const state = campaign('role', 'master');
    expect(ids(state, { login: 'master', role: 'master' })).toEqual([]);
    expect(ids(state)).toEqual(['spare']);
  });
});
