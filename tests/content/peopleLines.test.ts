import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { LONGEST_SAYING } from '../../src/core/map/people.ts';

describe('what people say to the players (Content)', () => {
  const state = sampleCampaign();

  it('gives every person and every vendor of the world something to say', () => {
    const silent = Object.values(state.maps).flatMap((map) =>
      [...map.people, ...map.vendors]
        .filter((each) => !each.says || each.says.length > LONGEST_SAYING)
        .map((each) => `${map.id}/${each.name}`),
    );
    expect(silent).toEqual([]);
  });

  it('thanks the party on handing in every quest that has a giver', () => {
    const unthanked = Object.values(state.quests)
      .filter((quest) => quest.giver && !quest.thanks)
      .map((quest) => quest.id);
    expect(unthanked).toEqual([]);
  });
});
