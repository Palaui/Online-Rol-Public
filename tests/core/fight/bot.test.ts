import { describe, expect, it } from 'vitest';
import { hitChance, planTurn } from '../../../src/core/fight/bot.ts';
import { estimateDifficulty, rate } from '../../../src/core/fight/difficulty.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import { seededRandom } from '../../../src/core/random.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, withClaw } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function fightWith(wolves: number, wolfFirst: boolean): GameState {
  const faces: Record<string, number> = { fighter_1: wolfFirst ? 1 : 20 };
  for (let index = 0; index < wolves; index += 1) {
    faces[`fighter_${index + 2}`] = wolfFirst ? 20 - index : 1;
  }
  return play(
    arena(),
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: wolves }],
    },
    { type: 'rollInitiative', faces, at: 1, reason: '' },
  );
}

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

function place(state: GameState, tiles: Record<string, { x: number; y: number }>): GameState {
  return Object.entries(tiles).reduce(
    (current, [fighter, to]) => reduce(current, { type: 'moveFighter', fighter, to, free: true }),
    state,
  );
}

describe('hit chance (Mechanics 5.3, 2.3)', () => {
  it('counts four d5 and the hidden ±3 of criticals and fumbles', () => {
    expect(hitChance(12)).toBeCloseTo(0.568);
    expect(hitChance(5)).toBeCloseTo(0.944);
    expect(hitChance(18)).toBeCloseTo(0.056);
    expect(hitChance(24)).toBe(0);
  });
});

describe('monster bot (Mechanics 5.13)', () => {
  it('walks towards the party when nobody is in reach', () => {
    const state = fightWith(1, true);
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    expect(plan.attack).toBeNull();
    expect(plan.move?.x).toBe(2);
  });

  it('steps next to its prey and bites when it can reach', () => {
    const state = place(fightWith(1, true), { fighter_2: { x: 3, y: 0 } });
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    expect(plan.attack?.target).toEqual({ x: 0, y: 0 });
    expect(plan.move && Math.max(plan.move.x, plan.move.y)).toBeLessThanOrEqual(1);
  });

  it('picks the area skill when it reaches more foes', () => {
    const state = place(fightWith(2, false), {
      fighter_2: { x: 1, y: 0 },
      fighter_3: { x: 1, y: 1 },
    });
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    expect(plan.attack?.choice).toEqual({ kind: 'weapon', weapon: 0, skill: 1 });
    expect(plan.move).toBeNull();
  });
});

describe('bot with skills (Mechanics 5.13)', () => {
  const CLAW = { kind: 'monster', skill: 0 };

  function wolves(state: GameState, tiles: Record<string, { x: number; y: number }>): GameState {
    return place(
      play(
        state,
        {
          type: 'startFight',
          map: 'field',
          characters: [HERO],
          monsters: [{ template: 'wolf', count: 2 }],
        },
        {
          type: 'rollInitiative',
          faces: { fighter_1: 1, fighter_2: 20, fighter_3: 2 },
          at: 1,
          reason: '',
        },
      ),
      tiles,
    );
  }

  function hurt(state: GameState, id: string, wounds: number): GameState {
    const fight = fightOf(state);
    return {
      ...state,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) => (each.id === id ? { ...each, wounds } : each)),
      },
    };
  }

  const healer = withClaw(
    arena(),
    {
      effect: 'heal',
      affects: 'allies',
      range: 3,
      cooldown: 1,
    },
    { damage: 2 },
  );
  const tiles = { fighter_1: { x: 0, y: 0 }, fighter_2: { x: 1, y: 0 }, fighter_3: { x: 3, y: 0 } };

  it('heals a hurt ally rather than biting weakly', () => {
    const state = hurt(wolves(healer, tiles), 'fighter_3', 3);
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    expect(plan.attack).toEqual({ choice: CLAW, target: { x: 3, y: 0 } });
  });

  it('keeps its heal when nobody needs it', () => {
    const state = wolves(healer, tiles);
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    expect(plan.attack?.choice).toEqual({ kind: 'bare' });
  });

  it('brings a fallen ally back', () => {
    const reviver = withClaw(
      arena(),
      {
        effect: 'revive',
        affects: 'allies',
        range: 3,
        cooldown: 3,
      },
      { damage: 2 },
    );
    const state = hurt(wolves(reviver, tiles), 'fighter_3', 4);
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    expect(plan.attack).toEqual({ choice: CLAW, target: { x: 3, y: 0 } });
  });

  it('dashes first to get closer when nobody is in reach', () => {
    const dasher = withClaw(arena(), { effect: 'dash', distance: 3, cooldown: 2 });
    const far = { fighter_1: { x: 0, y: 4 }, fighter_2: { x: 5, y: 4 }, fighter_3: { x: 5, y: 3 } };
    const state = wolves(dasher, far);
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    expect(plan.actsFirst).toBe(true);
    expect(plan.attack?.choice).toEqual(CLAW);
    expect(plan.move && Math.abs(plan.move.x) + Math.abs(plan.move.y - 4)).toBeLessThanOrEqual(1);
  });
});

describe('fight difficulty (Mechanics 5.14)', () => {
  it('rates by how often the party wins and how often an ally falls', () => {
    expect(rate(1, 0)).toBe('easy');
    expect(rate(1, 0.05)).toBe('easy');
    expect(rate(0.97, 0.3)).toBe('normal');
    expect(rate(1, 0.6)).toBe('hard');
    expect(rate(0.6, 0.5)).toBe('hard');
    expect(rate(0.2, 0.9)).toBe('deadly');
  });

  it('finds one wolf easy and a pack deadly, the same way every time with the same seed', () => {
    const setup = (count: number) => ({
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count }],
    });
    const easy = estimateDifficulty(arena(), setup(1), seededRandom(7), 60);
    expect(easy?.rating).toBe('easy');
    expect(easy?.winRate).toBeGreaterThan(0.95);
    const base = arena();
    const fierce: GameState = {
      ...base,
      gems: {
        ...base.gems,
        beast: {
          ...(base.gems.beast ?? fail()),
          bonus: { health: 10, movement: 3, armourClass: 12, damage: 4 },
        },
      },
    };
    const deadly = estimateDifficulty(fierce, setup(4), seededRandom(7), 60);
    expect(deadly?.rating).toBe('deadly');
    expect(estimateDifficulty(fierce, setup(4), seededRandom(7), 60)).toEqual(deadly);
  });

  it('leaves the real campaign untouched', () => {
    const state = arena();
    estimateDifficulty(
      state,
      { map: 'field', characters: [HERO], monsters: [{ template: 'wolf', count: 2 }] },
      seededRandom(1),
      5,
    );
    expect(state.fight).toBeNull();
    expect(state.characters[HERO]?.wounds).toBe(0);
  });
});

describe('player turns (Mechanics 5.12)', () => {
  it('let a player play only their own character turn', () => {
    const ownTurn = { ...fightWith(1, false), profile: 'player' as const };
    const moved = play(ownTurn, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 1, y: 0 },
      free: false,
    });
    expect(moved.fight?.fighters[0]?.tile).toEqual({ x: 1, y: 0 });
    expect(
      play(ownTurn, { type: 'moveFighter', fighter: 'fighter_1', to: { x: 3, y: 3 }, free: true }),
    ).toBe(ownTurn);
    expect(play(ownTurn, { type: 'rollInitiative', faces: {}, at: 1, reason: '' })).toBe(ownTurn);
    const wolfTurn = { ...fightWith(1, true), profile: 'player' as const };
    expect(play(wolfTurn, { type: 'endTurn' })).toBe(wolfTurn);
  });
});

function fail(): never {
  throw new Error('missing map');
}
