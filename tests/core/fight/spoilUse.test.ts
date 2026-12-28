import { describe, expect, it } from 'vitest';
import { currentFighter } from '../../../src/core/fight/fight.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { spoilUse } from '../../../src/core/state/spoils.ts';
import { HERO, slot, testCampaign } from '../state/testCampaign.ts';
import { arena, skillGem } from './arena.ts';

const POTION = { kind: 'gem', gem: 'potion' } as const;

function withPotions(state: GameState): GameState {
  const potion = { ...skillGem('potion', 'consumable', {}), casts: 'draught' };
  const draught = skillGem(
    'draught',
    'skill',
    { effect: 'heal', affects: 'allies' },
    { damage: 5 },
  );
  const bomb = { ...skillGem('bomb', 'consumable', {}), casts: 'spin' };
  return { ...state, gems: { ...state.gems, potion, draught, bomb } };
}

function hurt(state: GameState, wounds: number): GameState {
  const hero = state.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return { ...state, characters: { ...state.characters, [HERO]: { ...hero, wounds } } };
}

const use = { type: 'useSpoil', character: HERO, index: 0, face: 10, at: 1, reason: '' } as const;

describe('found pieces handled in the sheet (Mechanics 5.11)', () => {
  it('go into the slot chosen, the piece there going to the bank', () => {
    const state: GameState = {
      ...testCampaign(),
      spoils: [{ kind: 'gem', gem: 'guard' }],
    };
    const swapped = reduce(state, {
      type: 'placeSpoil',
      character: HERO,
      index: 0,
      slot: slot('passives', 0),
    });
    expect(swapped.characters[HERO]?.passives[0]).toEqual({ kind: 'gem', gem: 'guard' });
    expect(swapped.characters[HERO]?.bank[2]).toEqual({ kind: 'gem', gem: 'tough' });
    expect(swapped.spoils).toEqual([]);
    const full = { ...swapped, spoils: [{ kind: 'gem' as const, gem: 'tough' }] };
    expect(
      reduce(full, { type: 'placeSpoil', character: HERO, index: 0, slot: slot('passives', 0) }),
    ).toBe(full);
    expect(
      reduce(full, { type: 'placeSpoil', character: HERO, index: 0, slot: slot('passives', 1) })
        .characters[HERO]?.passives[1],
    ).toEqual({ kind: 'gem', gem: 'tough' });
    expect(
      reduce(full, { type: 'placeSpoil', character: HERO, index: 0, slot: slot('weapons', 0) }),
    ).toBe(full);
  });

  it('are used on oneself out of a fight for free: a potion heals (answers 382 A and 383)', () => {
    const state = hurt({ ...withPotions(testCampaign()), spoils: [POTION] }, 6);
    expect(spoilUse(state, HERO, 0)).toBe('now');
    const used = reduce(state, use);
    expect(used.characters[HERO]?.wounds).toBe(1);
    expect(used.spoils).toEqual([]);
    const bomb = { ...state, spoils: [{ kind: 'gem' as const, gem: 'bomb' }] };
    expect(spoilUse(bomb, HERO, 0)).toBeNull();
    expect(reduce(bomb, use)).toBe(bomb);
  });

  it('are used in a fight only on one’s own turn, spending its action', () => {
    let state = reduce(withPotions(arena()), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    });
    const ids = state.fight?.fighters.map((each) => each.id) ?? [];
    state = reduce(state, {
      type: 'rollInitiative',
      faces: Object.fromEntries(ids.map((id, at) => [id, at === 0 ? 20 : 1])),
      at: 0,
      reason: '',
    });
    state = hurt({ ...state, profile: 'player', spoils: [POTION, POTION] }, 6);
    expect(currentFighter(state.fight ?? fail())?.source).toEqual({ kind: 'character', id: HERO });
    expect(spoilUse(state, HERO, 0)).toBe('turn');
    const used = reduce(state, use);
    expect(used.characters[HERO]?.wounds).toBe(1);
    expect(used.spoils).toEqual([POTION]);
    expect(used.fight?.fighters.find((each) => each.source.kind === 'character')?.acted).toBe(true);
    expect(spoilUse(used, HERO, 0)).toBeNull();
    expect(reduce(used, use)).toBe(used);
  });
});

function fail(): never {
  throw new Error('no fight');
}
