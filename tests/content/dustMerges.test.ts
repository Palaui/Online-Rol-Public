import { describe, expect, it } from 'vitest';
import { mergePlan } from '../../src/core/gems/merging.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { startedCampaign } from './startingParty.ts';

function holding(dust: string, copies: number): GameState {
  const base = startedCampaign();
  const nil = base.characters.character_nil;
  if (!nil) {
    throw new Error('no Nil');
  }
  const bank = nil.bank.map((piece, index) =>
    index < copies ? { kind: 'gem' as const, gem: dust } : piece,
  );
  return {
    ...base,
    devices: [2, 3, 4],
    characters: { ...base.characters, character_nil: { ...nil, bank } },
  };
}

function plan(dust: string, copies: number) {
  const state = holding(dust, copies);
  const nil = state.characters.character_nil;
  if (!nil) {
    throw new Error('no Nil');
  }
  return mergePlan(
    state,
    nil,
    Array.from({ length: copies }, (_, index) => ({ area: 'bank' as const, index })),
  );
}

describe('merging dust (answer 460 A)', () => {
  it.each([
    ['gem_dust_white', 2, 'gem_dust_green'],
    ['gem_dust_green', 2, 'gem_dust_blue'],
    ['gem_dust_blue', 3, 'gem_dust_purple'],
  ])('turns %s ×%i into %s, whatever the die', (dust, copies, next) => {
    const merged = plan(dust, copies);
    if (typeof merged === 'string') {
      throw new Error(merged);
    }
    expect(merged.cost).toBe(copies);
    expect(merged.outcomes).toHaveLength(1);
    expect(merged.outcomes[0]).toMatchObject({ from: 1, to: 20 });
    expect(JSON.stringify(merged.outcomes[0]?.into)).toContain(next);
  });

  it('stops at purple', () => {
    expect(plan('gem_dust_purple', 3)).toBe('no_evolution');
  });
});
