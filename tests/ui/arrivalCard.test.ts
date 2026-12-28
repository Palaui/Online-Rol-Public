import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { arrivalKey } from '../../src/ui/placeEntries.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('a card on arriving at a place, in the videogame (Marc, 2026-11-10)', () => {
  const videogame: GameState = { ...startedCampaign(), profile: 'player', playMode: 'videogame' };

  it('offers to enter while the party stands at a place with nothing open', () => {
    expect(arrivalKey(videogame)).toBe(`${videogame.journey.place}@${videogame.journey.time}`);
  });

  it('not at a table, where the master opens places, nor once inside', () => {
    expect(arrivalKey({ ...videogame, playMode: 'role' })).toBeNull();
    const map = videogame.places[videogame.journey.place ?? '']?.maps[0] ?? '';
    const inside = reduce(videogame, {
      type: 'startFight',
      map,
      characters: Object.keys(videogame.characters),
      monsters: [],
      exploring: true,
    });
    expect(arrivalKey(inside)).toBeNull();
  });
});
