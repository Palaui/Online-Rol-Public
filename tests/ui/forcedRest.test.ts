import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/core/state/gameState.ts';
import { createStore } from '../../src/core/state/store.ts';
import { restOptions } from '../../src/ui/restButtons.ts';
import { startedCampaign } from '../content/startingParty.ts';

function atTheMine(playMode: GameState['playMode']): GameState {
  const base = startedCampaign();
  return {
    ...base,
    playMode,
    profile: 'master',
    fight: null,
    journey: { ...base.journey, place: 'place_old_mine', shortRests: [] },
  };
}

describe('a long rest in an unsafe place (answer 755 A)', () => {
  it('is never forced in the videogame mode, and says where to rest', () => {
    const { options, note } = restOptions(createStore(atTheMine('videogame')));
    expect(options[1]?.label).toBe('Descans llarg');
    expect(options[1]?.blocked).toBe(true);
    expect(note).toContain('un poble, un temple o un campament');
  });

  it('can still be forced by the master in a role game', () => {
    const { options } = restOptions(createStore(atTheMine('role')));
    expect(options[1]?.label).toBe('Forçar descans llarg');
    expect(options[1]?.blocked).toBe(false);
  });
});
