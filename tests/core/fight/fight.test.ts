import { describe, expect, it } from 'vitest';
import { characterStats } from '../../../src/core/character/stats.ts';
import { type AttackChoice, BARE_HANDS } from '../../../src/core/fight/attackChoices.ts';
import {
  currentFighter,
  type Fight,
  fighterHealth,
  fightResult,
} from '../../../src/core/fight/fight.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const start = (count = 2): Action => ({
  type: 'startFight',
  map: 'field',
  characters: [HERO],
  monsters: [{ template: 'wolf', count }],
});
const allRoll = (faces: Record<string, number>): Action => ({
  type: 'rollInitiative',
  faces,
  at: 1,
  reason: 'Iniciativa',
});

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

function placed(state: GameState, tiles: Record<string, { x: number; y: number }>): GameState {
  return Object.entries(tiles).reduce(
    (current, [fighter, to]) => reduce(current, { type: 'moveFighter', fighter, to, free: true }),
    state,
  );
}

const sword: AttackChoice = { kind: 'weapon', weapon: 0, skill: null };
const swing: AttackChoice = { kind: 'weapon', weapon: 0, skill: 1 };
const bow: AttackChoice = { kind: 'weapon', weapon: 1, skill: null };

function attack(
  target: { x: number; y: number },
  face: number,
  choice: AttackChoice = sword,
): Action {
  return { type: 'attack', fighter: 'fighter_1', choice, target, face, at: 2, reason: 'Atac' };
}

describe('starting a fight (Mechanics 5.9)', () => {
  it('places the party from the left and numbered monsters from the right', () => {
    const fight = fightOf(play(arena(), start()));
    expect(fight.fighters.map((each) => [each.name, each.side, each.tile])).toEqual([
      ['Hero', 'party', { x: 0, y: 0 }],
      ['Llop 1', 'foes', { x: 5, y: 0 }],
      ['Llop 2', 'foes', { x: 5, y: 1 }],
    ]);
    expect(fight.turn).toBe(-1);
  });

  it('only starts once, for the master, on a known map', () => {
    const fighting = play(arena(), start());
    expect(play(fighting, start())).toBe(fighting);
    const player = { ...arena(), profile: 'player' as const };
    expect(play(player, start())).toBe(player);
  });
});

describe('initiative (Mechanics 5.2)', () => {
  it('orders by d20 plus initiative and writes the rolls down', () => {
    const state = play(arena(), start(), allRoll({ fighter_1: 5, fighter_2: 9, fighter_3: 6 }));
    expect(fightOf(state).order).toEqual(['fighter_2', 'fighter_1', 'fighter_3']);
    expect(currentFighter(fightOf(state))?.id).toBe('fighter_2');
    expect(state.rolls.map((roll) => [roll.who, roll.spec.modifier, roll.faces[0]])).toEqual([
      ['Hero', 3, 5],
      ['Llop 1', 1, 9],
      ['Llop 2', 1, 6],
    ]);
  });

  it('waits until every standing fighter has a roll', () => {
    const state = play(arena(), start());
    expect(play(state, allRoll({ fighter_1: 5 }))).toBe(state);
  });
});

describe('moving in a fight (Mechanics 5.10, 6.3)', () => {
  it('spends movement on its turn, one tile up, down or across at a time, never onto others', () => {
    let state = play(arena(), start(1), allRoll({ fighter_1: 20, fighter_2: 1 }));
    state = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 1, y: 1 },
      free: false,
    });
    expect(fightOf(state).fighters[0]?.moved).toBe(2);
    const tooFar = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 3, y: 1 },
      free: false,
    });
    expect(tooFar).toBe(state);
    const notTheirTurn = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 4, y: 0 },
      free: false,
    });
    expect(notTheirTurn).toBe(state);
  });
});

describe('attacking (Mechanics 5.3, 5.4, 5.7, 5.8)', () => {
  const ready = (count = 1) =>
    placed(play(arena(), start(count), allRoll({ fighter_1: 20, fighter_2: 1, fighter_3: 1 })), {
      fighter_2: { x: 1, y: 0 },
      ...(count > 1 ? { fighter_3: { x: 1, y: 1 } } : {}),
    });

  it('hits when the d20 reaches the armour class, for attack plus damage minus reduction', () => {
    const state = play(ready(), attack({ x: 1, y: 0 }, 8));
    const wolf = fightOf(state).fighters[1];
    expect(wolf && fighterHealth(state, wolf).current).toBe(1);
    expect(fightOf(state).fighters[0]?.acted).toBe(true);
    expect(state.rolls.at(-1)).toMatchObject({ who: 'Hero', reason: 'Atac', faces: [8] });
    const missed = play(ready(), attack({ x: 1, y: 0 }, 7));
    expect(missed.fight?.fighters[1]?.wounds).toBe(0);
  });

  it('acts once per turn and only reaches as far as the weapon', () => {
    const once = play(ready(), attack({ x: 1, y: 0 }, 10));
    expect(play(once, attack({ x: 1, y: 0 }, 10))).toBe(once);
    const far = placed(ready(), { fighter_2: { x: 3, y: 0 } });
    expect(play(far, attack({ x: 3, y: 0 }, 10))).toBe(far);
    expect(play(far, attack({ x: 3, y: 0 }, 10, bow)).fight?.fighters[1]?.wounds).toBe(2);
  });

  it('turns a natural 1 into a miss and a natural 20 into a hit through the hidden ±3', () => {
    const state = ready();
    const wolf = state.monsters.wolf;
    if (!wolf) {
      throw new Error('missing wolf');
    }
    const toughWolf = {
      ...state,
      gems: {
        ...state.gems,
        beast: { ...(state.gems.beast ?? state.gems.core), bonus: { health: 30, armourClass: 22 } },
      },
    } as GameState;
    expect(play(toughWolf, attack({ x: 1, y: 0 }, 20)).fight?.fighters[1]?.wounds).toBe(4);
  });

  it('counts a weapon skill only when used, on every foe in its area', () => {
    const state = ready(2);
    const hero = state.characters[HERO];
    expect(hero && characterStats(state, hero).damage.value).toBe(1);
    const swung = play(state, attack({ x: 1, y: 0 }, 15, swing));
    expect(swung.fight?.fighters.map((each) => each.wounds)).toEqual([0, 4, 4]);
  });

  it('marks monsters down, skips them, and keeps their template for the loot', () => {
    let state = play(ready(), attack({ x: 1, y: 0 }, 15, swing));
    const fight = fightOf(state);
    const wolf = fight.fighters[1];
    expect(wolf && fighterHealth(state, wolf).current).toBe(0);
    expect(fight.defeated).toEqual(['wolf']);
    expect(fightResult(state, fight)).toBe('won');
    state = play(state, { type: 'endTurn' });
    expect(fightOf(state).round).toBe(2);
    expect(fightOf(state).turn).toBe(0);
    expect(fightOf(state).order[0]).toBe('fighter_1');
  });

  it('hurts characters for real, so their wounds stay after the fight, which is saved', () => {
    let state = play(arena(), start(1), allRoll({ fighter_1: 1, fighter_2: 20 }));
    state = placed(state, { fighter_1: { x: 4, y: 0 } });
    state = play(state, {
      type: 'attack',
      fighter: 'fighter_2',
      choice: BARE_HANDS,
      target: { x: 4, y: 0 },
      face: 15,
      at: 3,
      reason: 'Mossegada',
    });
    expect(state.characters[HERO]?.wounds).toBe(1);
    expect(restoreState(serializeState(state))).toEqual(state);
    const ended = play(state, { type: 'endFight', pieces: [], rolls: [] });
    expect(ended.fight).toBeNull();
    expect(ended.characters[HERO]?.wounds).toBe(1);
  });
});
