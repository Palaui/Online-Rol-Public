import { describe, expect, it } from 'vitest';
import { tripCardShown } from '../../src/ui/routeCards.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('a trip proposal shows in every view (table playtest)', () => {
  const state = startedCampaign();
  const asked = {
    ...state,
    journey: {
      ...state.journey,
      proposal: { to: 'place_goat_meadow', by: 'a', votes: { a: 'go' as const } },
    },
  };

  it('shows on the world map and while exploring a place', () => {
    expect(tripCardShown(asked, true, false)).toBe(true);
    expect(tripCardShown(asked, false, true)).toBe(true);
    expect(tripCardShown(asked, false, false)).toBe(false);
    expect(tripCardShown(state, false, true)).toBe(false);
  });
});
