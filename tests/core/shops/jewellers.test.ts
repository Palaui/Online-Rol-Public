import { describe, expect, it } from 'vitest';
import { accepts, mayTakeOut } from '../../../src/core/character/slots.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { fixedGems, unfixing, unfixPrice } from '../../../src/core/state/jewellers.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const MARKET = 'map_riudarenes_market';

function atTheJeweller(coins: Piece[]) {
  const base: GameState = startedCampaign();
  const [id, being] =
    Object.entries(base.characters).find(([, each]) => fixedGems(base, each).length > 0) ?? [];
  if (!id || !being) {
    throw new Error('nobody with a fixed gem');
  }
  const bank = being.bank.map((_, slot) => coins[slot] ?? null);
  const state = play(
    { ...base, characters: { ...base.characters, [id]: { ...being, bank } } },
    { type: 'startFight', map: MARKET, characters: [id], monsters: [], exploring: true },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 18, y: 4 }, free: true },
  );
  const jeweller = state.maps[MARKET]?.people.find((person) => person.unfixes);
  const character = state.characters[id];
  const from = character && fixedGems(state, character)[0];
  if (!jeweller || !character || !from) {
    throw new Error('no jeweller');
  }
  const action = { type: 'unfixGem', character: id, person: jeweller.id, from } as const;
  return { state, id, from, action, price: unfixPrice(state, character, from) };
}

describe('the jeweller (Mechanics 4.7)', () => {
  it('takes a fixed gem out of a weapon into the bank, for 2 raised to its rarity plus one', () => {
    const { state, id, from, action, price } = atTheJeweller([
      { kind: 'gem', gem: 'gem_money_gold' },
    ]);
    const weapon = state.characters[id]?.weapons[from.index];
    const gem = weapon?.kind === 'weapon' ? weapon.gems[from.gem] : null;
    const rarity = gem ? (state.gems[gem.gem]?.rarity ?? 0) : 0;
    expect(price).toBe(2 ** (rarity + 1));
    const done = play(state, action);
    const after = done.characters[id];
    const stripped = after?.weapons[from.index];
    expect(stripped?.kind === 'weapon' ? stripped.gems[from.gem] : 'missing').toBeNull();
    expect(after?.bank).toContainEqual(gem);
  });

  it('needs the coins, and someone beside them', () => {
    const poor = atTheJeweller([]);
    expect(unfixing(poor.state, poor.action)).toEqual({ problem: 'not_enough_coins' });
    const far = play(atTheJeweller([{ kind: 'gem', gem: 'gem_money_gold' }]).state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 4, y: 9 },
      free: true,
    });
    const action = atTheJeweller([]).action;
    expect(unfixing(far, action)).toBeNull();
  });
});

describe('gems bound to a weapon family (answer 522 B)', () => {
  it('never leave the weapon, not even at the jeweller; only the master can take them out', () => {
    const { state, id, from, action } = atTheJeweller([{ kind: 'gem', gem: 'gem_money_gold' }]);
    const weapon = state.characters[id]?.weapons[from.index];
    const gem = weapon?.kind === 'weapon' ? weapon.gems[from.gem] : null;
    const kind = gem ? state.gems[gem.gem] : undefined;
    if (!gem || !kind) {
      throw new Error('no gem');
    }
    const bound: GameState = {
      ...state,
      gems: { ...state.gems, [kind.id]: { ...kind, bound: true } },
    };
    const character = bound.characters[id];
    expect(character && fixedGems(bound, character)).toEqual([]);
    expect(unfixing(bound, action)).toBeNull();
    const slot = {
      character: id,
      area: 'weaponGems',
      index: from.index,
      gemIndex: from.gem,
    } as const;
    expect(mayTakeOut({ ...bound, profile: 'player' }, slot, gem)).toBe(false);
    expect(mayTakeOut({ ...bound, profile: 'master' }, slot, gem)).toBe(true);
  });

  it('only fit the kinds of weapon they are made for', () => {
    const { state, id, from } = atTheJeweller([]);
    const held = state.characters[id]?.weapons[from.index];
    const weapon = held?.kind === 'weapon' ? state.weapons[held.weapon] : undefined;
    const thrust = state.gems.gem_skill_thrust;
    if (!weapon || !thrust) {
      throw new Error('no weapon');
    }
    const other = weapon.icon === 'spear' ? 'dagger' : 'spear';
    const slot = {
      character: id,
      area: 'weaponGems',
      index: from.index,
      gemIndex: from.gem,
    } as const;
    const piece = { kind: 'gem', gem: 'gem_skill_thrust' } as const;
    const fitted = (fits: readonly (typeof weapon.icon)[]) =>
      accepts(
        { ...state, gems: { ...state.gems, gem_skill_thrust: { ...thrust, fits } } },
        slot,
        piece,
      );
    expect(fitted([other])).toBe(false);
    expect(fitted([weapon.icon, other])).toBe(true);
  });
});
