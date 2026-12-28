import { describe, expect, it } from 'vitest';
import {
  dismantleYield,
  isTierOne,
  pieceTier,
  tierVariants,
} from '../../../src/core/gems/tiers.ts';
import type { Character, GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const gem = (id: string): Piece => ({ kind: 'gem', gem: id });

function withBank(state: GameState, bank: (Piece | null)[], devices: number[] = []): GameState {
  const nil = state.characters.character_nil as Character;
  return {
    ...state,
    profile: 'master',
    devices,
    characters: { ...state.characters, character_nil: { ...nil, bank } },
  };
}

const bankSlot = (index: number) => ({ character: 'character_nil', area: 'bank' as const, index });

describe('tiers from dust (answers 399 A to 407 A)', () => {
  it('find the tier 1 of the same colour, none for whites, several when the line splits', () => {
    const state = startedCampaign();
    expect(tierVariants(state, 'gem', 'gem_passive_brave_heart')).toEqual([]);
    expect(tierVariants(state, 'gem', 'gem_passive_steady_heart')).toEqual([
      'gem_passive_firm_heart_green',
    ]);
    expect(tierVariants(state, 'gem', 'gem_passive_wind_feet').sort()).toEqual([
      'gem_passive_wary_feet_green',
      'gem_passive_winged_feet_green',
    ]);
    expect(tierVariants(state, 'gem', 'gem_passive_iron_heart')).toEqual([
      'gem_passive_firm_heart_purple',
    ]);
    expect(tierVariants(state, 'weapon', 'weapon_short_sword').sort()).toEqual([
      'weapon_duel_blade_green',
      'weapon_master_sword_green',
    ]);
    expect(isTierOne(state, 'gem', 'gem_passive_firm_heart_green')).toBe(true);
    expect(tierVariants(state, 'gem', 'gem_passive_firm_heart_green')).toEqual([]);
  });

  it('give one dust of the colour, two for a tier 1, and none for coins', () => {
    const state = startedCampaign();
    expect(dismantleYield(state, gem('gem_passive_steady_heart'))).toBe(1);
    expect(dismantleYield(state, gem('gem_passive_firm_heart_green'))).toBe(2);
    expect(dismantleYield(state, gem('gem_money_copper'))).toBe(0);
    expect(dismantleYield(state, gem('gem_dust_green'))).toBe(0);
  });

  it('dismantle a piece into dust in its slot, needing room for a second one', () => {
    const state = withBank(startedCampaign(), [
      gem('gem_passive_firm_heart_green'),
      null,
      gem('gem_money_copper'),
    ]);
    const done = reduce(state, { type: 'dismantle', slot: bankSlot(0) });
    expect(done.characters.character_nil?.bank).toEqual([
      gem('gem_dust_green'),
      gem('gem_dust_green'),
      gem('gem_money_copper'),
    ]);
    expect(done.log.at(-1)?.kind).toBe('dismantled');
    const full = withBank(startedCampaign(), [
      gem('gem_passive_firm_heart_green'),
      gem('gem_money_copper'),
    ]);
    expect(reduce(full, { type: 'dismantle', slot: bankSlot(0) })).toBe(full);
  });

  it('raise a piece with two dust of its colour and the device of three', () => {
    const bank = [gem('gem_passive_steady_heart'), gem('gem_dust_green'), gem('gem_dust_green')];
    const without = withBank(startedCampaign(), bank);
    const action = {
      type: 'tierUp',
      slot: bankSlot(0),
      into: 'gem_passive_firm_heart_green',
    } as const;
    expect(reduce(without, action)).toBe(without);
    const ready = withBank(startedCampaign(), bank, [3]);
    const raised = reduce(ready, action);
    expect(raised.characters.character_nil?.bank).toEqual([
      gem('gem_passive_firm_heart_green'),
      null,
      null,
    ]);
    expect(raised.log.at(-1)?.kind).toBe('tiered_up');
    const short = withBank(startedCampaign(), [bank[0] ?? null, bank[1] ?? null, null], [3]);
    expect(reduce(short, action)).toBe(short);
    const wrong = { ...action, into: 'gem_passive_oak_heart' };
    expect(reduce(ready, wrong)).toBe(ready);
  });
});

describe('the tier shown on a piece (answers 830 A and 831)', () => {
  it('is 1 on a lucky line and 0 on any other gem or weapon, none for coins and dust', () => {
    const state = startedCampaign();
    expect(pieceTier(state, 'gem', 'gem_passive_firm_heart_green')).toBe(1);
    expect(pieceTier(state, 'gem', 'gem_passive_steady_heart')).toBe(0);
    expect(pieceTier(state, 'gem', 'gem_passive_brave_heart')).toBe(0);
    expect(pieceTier(state, 'gem', 'gem_passive_iron_heart')).toBe(0);
    expect(pieceTier(state, 'weapon', 'weapon_short_sword')).toBe(0);
    expect(pieceTier(state, 'weapon', 'weapon_duel_blade_green')).toBe(1);
    expect(pieceTier(state, 'weapon', 'weapon_daze_mace_blue')).toBe(0);
    expect(pieceTier(state, 'weapon', 'weapon_daze_mace_purple')).toBe(0);
    expect(pieceTier(state, 'gem', 'gem_skill_thrust')).toBe(0);
    expect(pieceTier(state, 'gem', 'gem_money_copper')).toBeNull();
    expect(pieceTier(state, 'gem', 'gem_nobody')).toBeNull();
  });
});
