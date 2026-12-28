import { describe, expect, it } from 'vitest';
import { placeToOpen, withTableRecommendations } from '../../../src/core/master/recommendations.ts';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function atTable(): GameState {
  return { ...startedCampaign(), profile: 'master', playMode: 'role' };
}

describe('the master opens the place the party reached (answer 874 B)', () => {
  it('asks the master to open it while the party stands there with nothing open', () => {
    const state = atTable();
    expect(state.journey.place).not.toBeNull();
    expect(placeToOpen(state)).toBe(state.journey.place);
    const asked = withTableRecommendations(
      { ...state, journey: { ...state.journey, place: null } },
      state,
    );
    expect(promptsOf(asked).some((each) => each.id === `table:enter:${state.journey.place}`)).toBe(
      true,
    );
  });

  it('stops asking once a map is open', () => {
    const state = atTable();
    const map = state.places[state.journey.place ?? '']?.maps[0] ?? '';
    const open = reduce(state, {
      type: 'startFight',
      map,
      characters: Object.keys(state.characters),
      monsters: [],
      exploring: true,
    });
    expect(placeToOpen(open)).toBeNull();
  });
});
