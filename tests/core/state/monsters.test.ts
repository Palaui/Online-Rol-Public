import { describe, expect, it } from 'vitest';
import { characterStats } from '../../../src/core/character/stats.ts';
import { gemCopies } from '../../../src/core/gems/copies.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { testCampaign } from './testCampaign.ts';

const master = (): GameState => ({ ...testCampaign(), profile: 'master' });
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const WOLF: Action = {
  type: 'createMonster',
  monster: { name: ' Llop ', rarity: 2, passives: 2, skills: 1, family: null },
};

describe('skills on monsters (Mechanics 4.2)', () => {
  it('fit in the skill slots of monsters like in a weapon, and nothing else does', () => {
    const skillSlot = { character: 'monster_1', area: 'skills' as const, index: 0 };
    const placed = play(
      master(),
      WOLF,
      { type: 'takeNew', piece: { kind: 'gem', gem: 'spin' } },
      { type: 'touchSlot', slot: skillSlot },
    );
    expect(placed.monsters.monster_1?.skills).toEqual([{ kind: 'gem', gem: 'spin' }]);
    const refused = play(
      master(),
      WOLF,
      { type: 'takeNew', piece: { kind: 'gem', gem: 'tough' } },
      { type: 'touchSlot', slot: skillSlot },
      { type: 'addSlot', character: 'monster_1', area: 'weapons' },
      { type: 'addSlot', character: 'hero', area: 'skills' },
    );
    expect(refused.monsters.monster_1?.skills).toEqual([null]);
    expect(refused.monsters.monster_1?.weapons).toEqual([]);
    expect(refused.characters.hero?.skills).toEqual([]);
    expect(refused.hand).toEqual({ kind: 'gem', gem: 'tough' });
  });
});

describe('monster templates (Content 1.2)', () => {
  it('start with the basic core, no bank, and are shown to the master', () => {
    const state = play(master(), WOLF);
    expect(state.viewingMonster).toBe('monster_1');
    expect(state.monsters.monster_1).toEqual({
      id: 'monster_1',
      name: 'Llop',
      rarity: 2,
      core: { kind: 'gem', gem: 'core' },
      passives: [null, null],
      weapons: [],
      skills: [null],
      bank: [],
      wounds: 0,
      family: null,
      adjust: {},
      size: 1,
      loot: [],
    });
  });

  it('are filled like characters, but never get a bank', () => {
    const state = play(
      master(),
      WOLF,
      { type: 'takeNew', piece: { kind: 'gem', gem: 'tough' } },
      { type: 'touchSlot', slot: { character: 'monster_1', area: 'passives', index: 0 } },
      { type: 'addSlot', character: 'monster_1', area: 'bank' },
    );
    const wolf = state.monsters.monster_1;
    expect(wolf && characterStats(state, wolf).health.value).toBe(8);
    expect(wolf?.bank).toEqual([]);
    expect(gemCopies(state, 'tough')).toBe(2);
  });

  it('are renamed, duplicated and deleted, only by the master', () => {
    const state = play(
      master(),
      WOLF,
      {
        type: 'saveMonster',
        id: 'monster_1',
        details: { name: 'Llop alfa', rarity: 4, family: null },
      },
      { type: 'duplicateMonster', id: 'monster_1', name: 'Llop alfa (còpia)' },
    );
    expect(state.monsters.monster_1).toMatchObject({ name: 'Llop alfa', rarity: 4 });
    expect(state.monsters.monster_2?.name).toBe('Llop alfa (còpia)');
    expect(state.viewingMonster).toBe('monster_2');
    const deleted = play(state, { type: 'deleteMonster', id: 'monster_2' });
    expect(deleted.monsters.monster_2).toBeUndefined();
    expect(deleted.viewingMonster).toBeNull();
    const player = testCampaign();
    expect(play(player, WOLF)).toBe(player);
  });

  it('get their own stat adjustments without touching the shared gems', () => {
    const before = play(master(), WOLF, {
      type: 'duplicateMonster',
      id: 'monster_1',
      name: 'Altre',
    });
    const wolf = before.monsters.monster_1;
    const base = wolf ? characterStats(before, wolf) : null;
    const details = { name: 'Llop', rarity: 2, family: null };
    const state = play(before, {
      type: 'saveMonster',
      id: 'monster_1',
      details: { ...details, adjust: { health: 4, armourClass: -1, movement: 0 } },
    });
    const adjusted = state.monsters.monster_1;
    const other = state.monsters.monster_2;
    expect(adjusted?.adjust).toEqual({ health: 4, armourClass: -1 });
    expect(adjusted && characterStats(state, adjusted).health.value).toBe(
      (base?.health.value ?? 0) + 4,
    );
    expect(adjusted && characterStats(state, adjusted).armourClass.value).toBe(
      (base?.armourClass.value ?? 0) - 1,
    );
    expect(other && characterStats(state, other)).toEqual(base);
    expect(state.gems).toBe(before.gems);
    const refused = play(state, {
      type: 'saveMonster',
      id: 'monster_1',
      details: { ...details, adjust: { health: 1000 } },
    });
    expect(refused).toBe(state);
    expect(restoreState(serializeState(state))).toEqual(state);
  });

  it('stop being shown when the profile goes back to player, and are saved', () => {
    const state = play(master(), WOLF);
    expect(play(state, { type: 'setProfile', profile: 'player' }).viewingMonster).toBeNull();
    expect(restoreState(serializeState(state))).toEqual(state);
  });
});
