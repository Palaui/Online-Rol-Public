import { describe, expect, it } from 'vitest';
import { pieceIcon } from '../../src/ui/pieceIcon.ts';
import { describePiece } from '../../src/ui/piecePresenter.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('coins show what they are worth (answer 748 A)', () => {
  it('draws the value on the coin, and nothing on other gems', () => {
    const state = startedCampaign();
    const coin = describePiece(state, { kind: 'gem', gem: 'gem_money_copper' });
    const white = describePiece(state, { kind: 'gem', gem: 'gem_money_shard' });
    const gem = describePiece(state, { kind: 'gem', gem: 'gem_passive_reflexes' });
    if (!coin || !white || !gem) {
      throw new Error('no pieces');
    }
    expect(coin.value).toBe(2);
    expect(white.value).toBe(1);
    expect(pieceIcon(coin)).toContain('>2</text>');
    expect(gem.value).toBeUndefined();
    expect(pieceIcon(gem)).not.toMatch(/>\d+<\/text>/);
  });
});
