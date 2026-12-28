import { describe, expect, it } from 'vitest';
import { hungerText } from '../../src/ui/worldToolbar.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('the hunger bar on the world map (answer 667 A)', () => {
  it('says how long the food lasts, or that the party is hungry', () => {
    const state = startedCampaign();
    const fed = { ...state, meal: { since: state.journey.time - 60 * 3, hours: 12 } };
    expect(hungerText(fed)).toMatch(/9 h/);
    const hungry = { ...state, meal: { since: state.journey.time - 60 * 13, hours: 12 } };
    expect(hungerText(hungry)).toMatch(/gana/);
  });
});
