import { describe, expect, it } from 'vitest';
import type { Character, Piece } from '../../src/core/state/gameState.ts';
import { bankBlock, swapBlock } from '../../src/ui/foundSection.ts';
import { startedCampaign } from '../content/startingParty.ts';

const coin: Piece = { kind: 'gem', gem: 'gem_money_copper' };

describe('why a found piece cannot go somewhere (Marc: a short note on press or hover)', () => {
  it('says the bank is full, for keeping it and for swapping a worn piece out', () => {
    const nil = startedCampaign().characters.character_nil as Character;
    const full: Character = { ...nil, bank: nil.bank.map(() => coin) };
    expect(bankBlock(full, false)).toMatch(/ple/);
    expect(bankBlock(full, true)).toBeNull();
    expect(bankBlock({ ...full, bank: [...full.bank.slice(1), null] }, false)).toBeNull();
    expect(swapBlock(full, coin)).toMatch(/treus/);
    expect(swapBlock(full, null)).toBeNull();
  });
});
