import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/core/state/gameState.ts';
import { proposalArrived } from '../../src/ui/placePanels.ts';
import { startedCampaign } from '../content/startingParty.ts';

function proposing(state: GameState, to: string, by: string, votes: Record<string, 'go'>) {
  return { ...state, journey: { ...state.journey, proposal: { to, by, votes } } };
}

describe('a trip proposal closes an open place card (table playtest)', () => {
  const state = startedCampaign();

  it('closes for a new proposal, not for a vote on the same one', () => {
    const asked = proposing(state, 'place_goat_meadow', 'a', { a: 'go' });
    expect(proposalArrived(state, asked)).toBe(true);
    const voted = proposing(state, 'place_goat_meadow', 'a', { a: 'go', b: 'go' });
    expect(proposalArrived(asked, voted)).toBe(false);
    expect(proposalArrived(voted, proposing(state, 'place_old_mill', 'b', { b: 'go' }))).toBe(true);
    expect(proposalArrived(asked, state)).toBe(false);
  });
});
