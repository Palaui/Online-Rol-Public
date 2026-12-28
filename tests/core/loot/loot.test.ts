import { describe, expect, it } from 'vitest';
import {
  drawLoot,
  type LootTable,
  lootProblems,
  rollDie,
  rowFor,
} from '../../../src/core/loot/loot.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

const TABLE: LootTable = [
  { from: 1, to: 4, rewards: [] },
  {
    from: 5,
    to: 12,
    rewards: [{ kind: 'randomGem', types: ['playerPassive'], rarities: [1], count: 1 }],
  },
  {
    from: 13,
    to: 19,
    rewards: [
      { kind: 'gem', gem: 'tough', count: 2 },
      { kind: 'randomGem', types: ['money'], rarities: [], count: 1 },
    ],
  },
  { from: 20, to: 20, rewards: [{ kind: 'randomWeapon', rarities: [], count: 1 }] },
];

const master = (): GameState => ({ ...testCampaign(), profile: 'master' });
const first = () => 0;

describe('loot tables (Content 1.3)', () => {
  it('finds the row of a roll, and nothing outside every row', () => {
    expect(rowFor(TABLE, 4)?.from).toBe(1);
    expect(rowFor(TABLE, 12)?.from).toBe(5);
    expect(rowFor([{ from: 5, to: 6, rewards: [] }], 3)).toBeUndefined();
  });

  it('drops given pieces, and random ones only from what fits the filter', () => {
    const state = testCampaign();
    expect(drawLoot(state, TABLE, 2, first)).toEqual([]);
    expect(drawLoot(state, TABLE, 7, first)).toEqual([{ kind: 'gem', gem: 'guard' }]);
    expect(drawLoot(state, TABLE, 15, first)).toEqual([
      { kind: 'gem', gem: 'tough' },
      { kind: 'gem', gem: 'tough' },
      { kind: 'gem', gem: 'coin' },
    ]);
    expect(drawLoot(state, TABLE, 20, first)).toEqual([{ kind: 'weapon', weapon: 'sword' }]);
    const nothingFits: LootTable = [
      {
        from: 1,
        to: 20,
        rewards: [{ kind: 'randomGem', types: ['core'], rarities: [6], count: 3 }],
      },
    ];
    expect(drawLoot(state, nothingFits, 9, first)).toEqual([]);
  });

  it('rolls a d20 from 1 to 20', () => {
    expect(rollDie(() => 0)).toBe(1);
    expect(rollDie(() => 0.999)).toBe(20);
  });

  it('refuses overlapping or impossible ranges, counts and unknown pieces', () => {
    const state = testCampaign();
    expect(lootProblems(state, TABLE)).toEqual([]);
    expect(lootProblems(state, [...TABLE, { from: 4, to: 5, rewards: [] }])).toEqual([
      'ranges_overlap',
    ]);
    expect(lootProblems(state, [{ from: 0, to: 21, rewards: [] }])).toEqual(['range_out_of_range']);
    expect(
      lootProblems(state, [{ from: 1, to: 2, rewards: [{ kind: 'gem', gem: 'nope', count: 0 }] }]),
    ).toEqual(['count_out_of_range', 'unknown_piece']);
    expect(
      lootProblems(state, [
        { from: 1, to: 2, rewards: [{ kind: 'randomWeapon', rarities: [9], count: 1 }] },
      ]),
    ).toEqual(['filter_out_of_range']);
  });
});

describe('monster loot (Content 1.3, 1.4)', () => {
  const withWolf = (): GameState =>
    reduce(master(), {
      type: 'createMonster',
      monster: { name: 'Llop', rarity: 1, passives: 0, skills: 0, family: null },
    });

  it('is saved on the monster only when the table is valid', () => {
    const state = withWolf();
    const saved = reduce(state, { type: 'saveLoot', id: 'monster_1', table: TABLE });
    expect(saved.monsters.monster_1?.loot).toEqual(TABLE);
    const broken: Action = {
      type: 'saveLoot',
      id: 'monster_1',
      table: [...TABLE, { from: 3, to: 3, rewards: [] }],
    };
    expect(reduce(state, broken)).toBe(state);
  });

  it('forgets rewards of a gem or weapon that gets deleted', () => {
    const saved = reduce(withWolf(), { type: 'saveLoot', id: 'monster_1', table: TABLE });
    const coinless = reduce(saved, {
      type: 'saveLoot',
      id: 'monster_1',
      table: [{ from: 1, to: 20, rewards: [{ kind: 'gem', gem: 'coin', count: 1 }] }],
    });
    const deleted = reduce(coinless, { type: 'deleteGem', id: 'coin' });
    expect(deleted.monsters.monster_1?.loot).toEqual([{ from: 1, to: 20, rewards: [] }]);
  });

  it('is given into free bank slots, only when they are enough', () => {
    const state = master();
    const given = reduce(state, {
      type: 'giveLoot',
      character: HERO,
      pieces: [{ kind: 'gem', gem: 'coin' }],
    });
    expect(given.characters[HERO]?.bank[2]).toEqual({ kind: 'gem', gem: 'coin' });
    const tooMuch: Action = {
      type: 'giveLoot',
      character: HERO,
      pieces: [
        { kind: 'gem', gem: 'coin' },
        { kind: 'gem', gem: 'coin' },
      ],
    };
    expect(reduce(state, tooMuch)).toBe(state);
  });
});

describe('pieces kept out of random loot (Content 1.3)', () => {
  it('are never drawn at random, but still given by name', () => {
    const state = master();
    const kept: GameState = {
      ...state,
      gems: Object.fromEntries(
        Object.entries(state.gems).map(([id, gem]) => [id, { ...gem, randomLoot: false }]),
      ),
      weapons: Object.fromEntries(
        Object.entries(state.weapons).map(([id, weapon]) => [id, { ...weapon, randomLoot: false }]),
      ),
    };
    const anything: LootTable = [
      {
        from: 1,
        to: 20,
        rewards: [
          { kind: 'randomGem', types: [], rarities: [], count: 3 },
          { kind: 'randomWeapon', rarities: [], count: 3 },
          { kind: 'gem', gem: 'tough', count: 1 },
        ],
      },
    ];
    expect(drawLoot(kept, anything, 7, first)).toEqual([{ kind: 'gem', gem: 'tough' }]);
    expect(drawLoot(state, anything, 7, first)).toHaveLength(7);
  });
});
