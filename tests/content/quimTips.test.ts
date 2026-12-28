import { describe, expect, it } from 'vitest';
import { laterSaying } from '../../src/core/map/people.ts';
import { startedCampaign } from './startingParty.ts';

describe('Quim points to the guilds and the arena (answer 754 B)', () => {
  it('tells about them once the first quest is done, and not before', () => {
    const state = startedCampaign();
    const quim = state.maps.map_riudarenes_market?.people.find(
      (person) => person.id === 'person_innkeeper',
    );
    if (!quim) {
      throw new Error('no Quim');
    }
    const after = laterSaying(state, quim, (quest) => quest === 'quest_goat_meadow');
    expect(after).toMatch(/tauler dels gremis/i);
    expect(after).toMatch(/l’arena/);
    expect(laterSaying(state, quim)).toBeUndefined();
  });
});
