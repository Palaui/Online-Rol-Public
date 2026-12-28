import { describe, expect, it } from 'vitest';
import { voters } from '../../../src/core/decisions/decisions.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Character, GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { adviceFor, adviceShown } from '../../../src/core/tutorial/advice.ts';
import { withPartyWiped } from '../../../src/core/world/wipe.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const NIL = 'character_nil';
const oak: Piece = { kind: 'gem', gem: 'gem_passive_oak_heart' };
const gold: Piece = { kind: 'gem', gem: 'gem_money_gold' };

function withNil(
  change: (nil: Character) => Character,
  devices: readonly number[] = [],
): GameState {
  const state: GameState = { ...startedCampaign(), profile: 'master', devices: [...devices] };
  const nil = state.characters[NIL] as Character;
  const plain: Character = {
    ...nil,
    passives: nil.passives.map(() => null),
    bank: nil.bank.map(() => null),
  };
  return { ...state, characters: { ...state.characters, [NIL]: change(plain) } };
}

const bankWith =
  (pieces: readonly Piece[]) =>
  (nil: Character): Character => ({
    ...nil,
    bank: nil.bank.map((slot, index) => pieces[index] ?? slot),
  });

describe('Quim’s advice after a wipe (answer 637 A)', () => {
  it('points at what the party is missing first', () => {
    expect(adviceFor(withNil(bankWith([oak])), [NIL])).toBe('equip');
    const worn = (nil: Character): Character => ({
      ...bankWith([oak])(nil),
      passives: nil.passives.map(() => oak as Character['passives'][number]),
    });
    expect(adviceFor(withNil(worn, [2]), [NIL])).toBe('merge');
    expect(adviceFor(withNil(worn), [NIL])).not.toBe('merge');
    expect(adviceFor(withNil(bankWith([gold, gold, gold, gold, gold])), [NIL])).toBe('shop');
    expect(
      adviceFor(
        withNil((nil) => nil),
        [NIL],
      ),
    ).toBe('skills');
  });

  it('shows after the wipe until each player closes it; the master closes only their own', () => {
    const wiped = withPartyWiped(withNil(bankWith([oak])), [NIL]);
    expect(wiped.advice?.kind).toBe('equip');
    expect(isGameState(wiped)).toBe(true);
    const [first, second] = voters(wiped);
    const one = reduce(
      { ...wiped, profile: 'player' },
      { type: 'adviceSeen', character: first ?? '' },
    );
    expect(adviceShown(one, first ?? '')).toBeNull();
    expect(adviceShown(one, second ?? '')).toBe('equip');
    const master = reduce(wiped, { type: 'adviceSeen' });
    expect(adviceShown(master, null)).toBeNull();
    expect(adviceShown(master, second ?? '')).toBe('equip');
  });
});

describe('Quim’s cards in the videogame', () => {
  it('close once for every character', () => {
    const wiped = withPartyWiped(withNil(bankWith([oak])), [NIL]);
    const solo: GameState = { ...wiped, playMode: 'videogame', profile: 'player' };
    const closed = reduce(solo, { type: 'adviceSeen' });
    for (const character of voters(solo)) {
      expect(adviceShown(closed, character)).toBeNull();
    }
  });
});
