import { describe, expect, it } from 'vitest';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function holding(): GameState {
  const base = { ...startedCampaign(), profile: 'player' as const, selected: 'character_nil' };
  const nil = base.characters.character_nil;
  if (!nil) {
    throw new Error('no Nil');
  }
  const bank = nil.bank.map((piece, index) =>
    index === 0 ? { kind: 'gem' as const, gem: 'gem_dust_green' } : piece,
  );
  return { ...base, characters: { ...base.characters, character_nil: { ...nil, bank } } };
}

describe('throwing a piece away from the bank (answer 461 A)', () => {
  it('empties the slot whenever the character wants and says so in the log', () => {
    const state = holding();
    const dropped = reduce(state, { type: 'dropFromBank', character: 'character_nil', index: 0 });
    expect(dropped.characters.character_nil?.bank[0]).toBeNull();
    expect(dropped.spoils).toEqual(state.spoils);
    const entry = dropped.log.at(-1);
    expect(entry?.kind).toBe('bank_dropped');
    expect(entry?.pieces).toEqual([{ kind: 'gem', gem: 'gem_dust_green' }]);
  });

  it('leaves an empty slot alone', () => {
    const state = holding();
    const once = reduce(state, { type: 'dropFromBank', character: 'character_nil', index: 0 });
    expect(reduce(once, { type: 'dropFromBank', character: 'character_nil', index: 0 })).toBe(once);
  });
});
