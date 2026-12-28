import { describe, expect, it } from 'vitest';
import { reduce } from '../../src/core/state/reduce.ts';
import { placeCardKey } from '../../src/ui/placePanels.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('an open place card follows the party (four-player playtest)', () => {
  const state = { ...startedCampaign(), profile: 'master' as const };

  it('redraws when the party moves, and not for unrelated changes', () => {
    const before = placeCardKey(state, 'place_goat_meadow');
    const moved = reduce(state, { type: 'placeParty', place: 'place_goat_meadow' });
    expect(moved.journey.place).toBe('place_goat_meadow');
    expect(placeCardKey(moved, 'place_goat_meadow')).not.toBe(before);
    const selected = { ...state, selected: Object.keys(state.characters)[1] ?? '' };
    expect(placeCardKey(selected, 'place_goat_meadow')).toBe(before);
  });
});
