import { describe, expect, it } from 'vitest';
import { PLAIN_SKILL } from '../../../src/core/gems/gems.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function duel(): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return play(
    {
      ...base,
      gems: {
        ...base.gems,
        aim: {
          id: 'aim',
          name: 'aim',
          type: 'playerPassive',
          rarity: 1,
          description: '',
          bonus: { armourClassReduction: 2, initiative: 3 },
          extractable: true,
          stride: 'walking',
          casts: null,
          family: null,
          evolutions: [],
          skill: PLAIN_SKILL,
        },
      },
      characters: {
        ...base.characters,
        [HERO]: { ...hero, passives: [{ kind: 'gem', gem: 'aim' }] },
      },
    },
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 1 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 2, y: 1 }, free: true },
  );
}

describe('rolls keep their modifiers (answer 457 A)', () => {
  it('keeps the initiative bonus as a named part', () => {
    const withBonus = duel().rolls.filter((each) =>
      (each.parts ?? []).some((part) => part.key === 'initiative'),
    );
    expect(withBonus.length).toBeGreaterThan(0);
    for (const each of withBonus) {
      expect(each.spec.modifier).toBe(
        (each.parts ?? []).reduce((sum, part) => sum + part.value, 0),
      );
    }
  });

  it('adds the precision to an attack roll and keeps the target’s armour class', () => {
    const state = play(duel(), {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'bare' },
      target: { x: 2, y: 1 },
      face: 12,
      at: 5,
      reason: 'strike',
    });
    const roll = state.rolls.at(-1);
    expect(roll?.reason).toBe('strike');
    const precision = (roll?.parts ?? []).find((part) => part.key === 'armourClassReduction');
    expect(precision?.value).toBeGreaterThanOrEqual(2);
    expect(roll?.spec.modifier).toBe(precision?.value);
    expect(roll?.against?.key).toBe('armourClass');
  });
});
