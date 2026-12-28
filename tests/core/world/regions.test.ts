import { describe, expect, it } from 'vitest';
import { reduce } from '../../../src/core/state/reduce.ts';
import { FIRST_REGION, regionOf } from '../../../src/core/world/regions.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('comarques (answer 843 A)', () => {
  it('puts every place without one in the valley, and saving keeps it', () => {
    const state = { ...startedCampaign(), profile: 'master' as const };
    const place = Object.values(state.places)[0];
    if (!place) {
      throw new Error('no place');
    }
    expect(Object.values(state.places).every((each) => regionOf(each) === FIRST_REGION)).toBe(true);
    const { id, tile: _, maps: __, ...draft } = place;
    const saved = reduce(state, { type: 'savePlace', id, place: draft });
    expect(saved.places[id]?.region).toBe(FIRST_REGION);
  });
});
