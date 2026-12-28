import { describe, expect, it } from 'vitest';
import { rowText } from '../../src/ui/lootPresenter.ts';
import { testCampaign } from '../core/state/testCampaign.ts';

describe('loot rows as the master reads them (Content 1.3)', () => {
  it('says the range and every reward, or nothing', () => {
    const state = testCampaign();
    expect(rowText(state, { from: 1, to: 4, rewards: [] })).toBe('1–4 · Res');
    expect(
      rowText(state, {
        from: 13,
        to: 19,
        rewards: [
          { kind: 'gem', gem: 'tough', count: 2 },
          { kind: 'randomGem', types: ['playerPassive'], rarities: [2, 1], count: 1 },
        ],
      }),
    ).toBe('13–19 · 2× tough + 1× gema aleatòria (Passiva de personatge · raresa 1, 2)');
    expect(
      rowText(state, {
        from: 20,
        to: 20,
        rewards: [{ kind: 'randomWeapon', rarities: [], count: 1 }],
      }),
    ).toBe('20 · 1× arma aleatòria (qualsevol)');
  });
});
