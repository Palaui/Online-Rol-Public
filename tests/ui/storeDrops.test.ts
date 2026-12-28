import { describe, expect, it } from 'vitest';
import { withCart } from '../../src/core/state/cart.ts';
import type { Character, GameState, Piece } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { stowSteps, takeSteps } from '../../src/ui/storeDrops.ts';
import { startedCampaign } from '../content/startingParty.ts';

const gem = (id: string): Piece => ({ kind: 'gem', gem: id });
const NIL = 'character_nil';

function party(bank: (Piece | null)[]): GameState {
  const base = { ...startedCampaign(), profile: 'player' as const, selected: NIL };
  const nil = base.characters.character_nil as Character;
  return withCart({ ...base, characters: { ...base.characters, [NIL]: { ...nil, bank } } }, 6);
}

const play = (state: GameState, steps: readonly Parameters<typeof reduce>[1][] | null) =>
  (steps ?? []).reduce(reduce, state);

describe('dragging pieces to and from the cart (answer 448 A)', () => {
  it('puts a bank piece in the cart slot it is dropped on, and takes it back to a chosen bank slot', () => {
    const state = party([gem('gem_dust_green'), null, null]);
    const spot = { store: 'cart', slot: 3, character: NIL } as const;
    const stowed = play(state, stowSteps(state, { character: NIL, area: 'bank', index: 0 }, spot));
    expect(stowed.cart?.[3]).toEqual(gem('gem_dust_green'));
    const back = play(stowed, takeSteps(stowed, spot, { character: NIL, area: 'bank', index: 2 }));
    expect(back.characters[NIL]?.bank).toEqual([null, null, gem('gem_dust_green')]);
    expect(back.cart?.every((piece) => piece === null)).toBe(true);
  });

  it('refuses a full slot of the cart or the bank', () => {
    const state = { ...party([gem('gem_dust_green'), gem('gem_dust_blue')]) };
    const full = { ...state, cart: [gem('gem_dust_red'), null, null, null, null, null] };
    const spot = { store: 'cart', slot: 0, character: NIL } as const;
    expect(stowSteps(full, { character: NIL, area: 'bank', index: 0 }, spot)).toBeNull();
    expect(takeSteps(full, spot, { character: NIL, area: 'bank', index: 1 })).toBeNull();
  });

  it('takes an equipped piece through a free bank slot, and puts a cart piece straight on', () => {
    const state = party([null, null]);
    const nil = state.characters[NIL];
    const index = nil?.passives.findIndex((piece) => piece !== null) ?? -1;
    const worn = nil?.passives[index];
    if (!worn || index < 0) {
      throw new Error('nothing worn');
    }
    const spot = { store: 'cart', slot: 1, character: NIL } as const;
    const from = { character: NIL, area: 'passives', index } as const;
    const steps = stowSteps(state, from, spot);
    expect(steps?.map((step) => step.type)).toEqual(['moveSlot', 'stowInCart']);
    const stowed = play(state, steps);
    expect(stowed.cart?.[1]).toEqual(worn);
    expect(stowed.characters[NIL]?.passives[index]).toBeNull();
    const worn2 = play(stowed, takeSteps(stowed, spot, from));
    expect(worn2.characters[NIL]?.passives[index]).toEqual(worn);
    expect(worn2.characters[NIL]?.bank).toEqual([null, null]);
  });

  it('needs a free bank slot to move an equipped piece', () => {
    const state = party([gem('gem_dust_green')]);
    const index = state.characters[NIL]?.passives.findIndex((piece) => piece !== null) ?? -1;
    const spot = { store: 'cart', slot: 0, character: NIL } as const;
    expect(stowSteps(state, { character: NIL, area: 'passives', index }, spot)).toBeNull();
  });
});
