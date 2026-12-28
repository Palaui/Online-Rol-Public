import { describe, expect, it } from 'vitest';
import { moneyValue } from '../../../src/core/gems/gems.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, slot, testCampaign } from './testCampaign.ts';

function play(state: GameState, ...actions: Action[]): GameState {
  return actions.reduce(reduce, state);
}

function hero(state: GameState) {
  const found = state.characters[HERO];
  if (!found) {
    throw new Error('missing hero');
  }
  return found;
}

const touch = (...args: Parameters<typeof slot>): Action => ({
  type: 'touchSlot',
  slot: slot(...args),
});

const move = (from: Parameters<typeof slot>, to: Parameters<typeof slot>): Action => ({
  type: 'moveSlot',
  from: slot(...from),
  to: slot(...to),
});

describe('dragging a piece onto another slot (Screens 2.2)', () => {
  it('moves it to an empty slot or swaps it with what is there, all at once', () => {
    const moved = play(testCampaign(), move(['bank', 0], ['passives', 1]));
    expect(hero(moved).passives[1]).toEqual({ kind: 'gem', gem: 'guard' });
    expect(hero(moved).bank[0]).toBeNull();
    expect(moved.hand).toBeNull();
    const swapped = play(testCampaign(), move(['bank', 0], ['passives', 0]));
    expect(hero(swapped).passives[0]).toEqual({ kind: 'gem', gem: 'guard' });
    expect(hero(swapped).bank[0]).toEqual({ kind: 'gem', gem: 'tough' });
  });

  it('changes nothing when it does not fit, the swap would not fit back, or a hand is full', () => {
    const state = testCampaign();
    expect(play(state, move(['bank', 0], ['weapons', 0]))).toBe(state);
    expect(play(state, move(['bank', 1], ['passives', 1]))).toBe(state);
    expect(play(state, move(['passives', 0], ['bank', 1]))).toBe(state);
    expect(play(state, move(['bank', 0], ['bank', 0]))).toBe(state);
    expect(play(state, move(['bank', 2], ['bank', 0]))).toBe(state);
    const holding = play(state, touch('bank', 1));
    expect(play(holding, move(['bank', 0], ['bank', 2]))).toBe(holding);
  });
});

describe('moving pieces (Mechanics 3.4)', () => {
  it('picks a piece into the hand and places it in a slot that takes it', () => {
    const picked = play(testCampaign(), touch('bank', 0));
    expect(picked.hand).toEqual({ kind: 'gem', gem: 'guard' });
    expect(hero(picked).bank[0]).toBeNull();
    const placed = play(picked, touch('passives', 1));
    expect(placed.hand).toBeNull();
    expect(hero(placed).passives[1]).toEqual({ kind: 'gem', gem: 'guard' });
  });

  it('only places a gem where its type fits (Mechanics 3.2)', () => {
    const holdingPassive = play(testCampaign(), touch('bank', 0));
    for (const target of [touch('weaponGems', 0, 1), touch('weapons', 0), touch('core', 0)]) {
      expect(play(holdingPassive, target)).toBe(holdingPassive);
    }
    const holdingSkill = play(testCampaign(), touch('bank', 1));
    expect(play(holdingSkill, touch('passives', 1))).toBe(holdingSkill);
    expect(hero(play(holdingSkill, touch('weaponGems', 0, 1))).weapons[0]?.gems[1]).toEqual({
      kind: 'gem',
      gem: 'spin',
    });
  });

  it('swaps with what was in the slot', () => {
    const state = play(testCampaign(), touch('bank', 0), touch('passives', 0));
    expect(hero(state).passives[0]).toEqual({ kind: 'gem', gem: 'guard' });
    expect(state.hand).toEqual({ kind: 'gem', gem: 'tough' });
  });

  it('carries a weapon with its gems, and the bank takes anything', () => {
    const state = play(testCampaign(), touch('weapons', 0), touch('bank', 2));
    expect(hero(state).weapons[0]).toBeNull();
    expect(hero(state).bank[2]).toMatchObject({ kind: 'weapon', gems: [{ gem: 'sharp' }, null] });
  });

  it('ignores empty slots with an empty hand and slots that do not exist', () => {
    const state = testCampaign();
    expect(play(state, touch('passives', 1))).toBe(state);
    expect(play(state, touch('passives', 9))).toBe(state);
    expect(play(state, touch('weaponGems', 3, 0))).toBe(state);
  });
});

describe('the core gem (Mechanics 3.4)', () => {
  it('never leaves its slot, and only the master swaps it for another core', () => {
    const player = testCampaign();
    expect(play(player, touch('core', 0))).toBe(player);
    const master = reduce(player, { type: 'setProfile', profile: 'master' });
    expect(play(master, touch('core', 0))).toBe(master);
    const holding = play(master, { type: 'takeNew', piece: { kind: 'gem', gem: 'core' } });
    const swapped = play(holding, touch('core', 0));
    expect(hero(swapped).core).toEqual({ kind: 'gem', gem: 'core' });
    expect(swapped.hand).toEqual({ kind: 'gem', gem: 'core' });
  });
});

describe('master tools (Mechanics 1.1)', () => {
  const master = (state: GameState) => reduce(state, { type: 'setProfile', profile: 'master' });

  it('adds and removes empty slots, only as master', () => {
    const add: Action = { type: 'addSlot', character: HERO, area: 'bank' };
    const player = testCampaign();
    expect(play(player, add)).toBe(player);
    const grown = play(master(testCampaign()), add);
    expect(hero(grown).bank).toHaveLength(4);
    const remove: Action = { type: 'removeSlot', character: HERO, area: 'bank' };
    expect(hero(play(grown, remove, remove)).bank).toHaveLength(2);
    expect(hero(play(grown, remove, remove, remove)).bank).toHaveLength(2);
  });

  it('takes new copies of any gem or weapon into the hand, and throws them away', () => {
    const state = master(testCampaign());
    const sword = play(state, { type: 'takeNew', piece: { kind: 'weapon', weapon: 'sword' } });
    expect(sword.hand).toEqual({ kind: 'weapon', weapon: 'sword', gems: [null, null] });
    expect(play(sword, { type: 'takeNew', piece: { kind: 'gem', gem: 'coin' } })).toBe(sword);
    expect(play(sword, { type: 'discardHand' }).hand).toBeNull();
    expect(play(state, { type: 'takeNew', piece: { kind: 'gem', gem: 'nope' } })).toBe(state);
    const player = testCampaign();
    expect(play(player, { type: 'takeNew', piece: { kind: 'gem', gem: 'coin' } })).toBe(player);
  });
});

describe('money (Mechanics 4.4)', () => {
  it('is worth exactly the coins it takes to make it', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((rarity) => moneyValue({ rarity }))).toEqual([
      1, 2, 4, 12, 36, 144, 720,
    ]);
  });
});

describe('fixed weapon gems (Mechanics 4.7)', () => {
  const fixed = (state: GameState): GameState => {
    const sharp = state.gems.sharp;
    if (!sharp) {
      throw new Error('missing sharp');
    }
    return { ...state, gems: { ...state.gems, sharp: { ...sharp, extractable: false } } };
  };

  it('stay in their weapon for players, who cannot take them out or swap them', () => {
    const state = fixed(testCampaign());
    expect(reduce(state, { type: 'touchSlot', slot: slot('weaponGems', 0, 0) })).toBe(state);
    const holding = reduce(state, { type: 'touchSlot', slot: slot('bank', 1) });
    expect(reduce(holding, { type: 'touchSlot', slot: slot('weaponGems', 0, 0) })).toBe(holding);
    const intoEmpty = reduce(holding, { type: 'touchSlot', slot: slot('weaponGems', 0, 1) });
    expect(intoEmpty.characters.hero?.weapons[0]?.gems[1]).toEqual({ kind: 'gem', gem: 'spin' });
  });

  it('move with their weapon, and the master can still take them out', () => {
    const state = fixed(testCampaign());
    const weapon = reduce(state, { type: 'touchSlot', slot: slot('weapons', 0) });
    expect(weapon.hand).toMatchObject({ kind: 'weapon', weapon: 'sword' });
    const master = reduce(
      { ...state, profile: 'master' },
      {
        type: 'touchSlot',
        slot: slot('weaponGems', 0, 0),
      },
    );
    expect(master.hand).toEqual({ kind: 'gem', gem: 'sharp' });
  });
});
