import { describe, expect, it } from 'vitest';
import { text } from '../../src/content/text/texts.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { roadUnknown, travelEndsExploring } from '../../src/ui/routeCards.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('a place the party cannot reach yet (answer 645 A)', () => {
  const state: GameState = { ...startedCampaign(), profile: 'master', playMode: 'videogame' };
  const mill = state.places.place_mill_fields;
  const home = state.places.place_riudarenes;

  it('tells the group to leave by the road and find the way', () => {
    expect(mill && roadUnknown(state, mill)).toBe(true);
    expect(home && roadUnknown(state, home)).toBe(false);
    expect(mill && roadUnknown({ ...state, profile: 'player', playMode: 'role' }, mill)).toBe(true);
  });
});

describe('travelling from an open exploration (chapter 1 playtest)', () => {
  it('says that going ends the exploration', () => {
    const state = startedCampaign();
    expect(travelEndsExploring(state)).toBe(false);
    const exploring = reduce(
      { ...state, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_riudarenes_market',
        characters: Object.keys(state.characters),
        monsters: [],
        exploring: true,
      },
    );
    expect(travelEndsExploring(exploring)).toBe(true);
    expect(text('travel_ends_explore')).toMatch(/s'acaba l'exploració/);
  });
});
