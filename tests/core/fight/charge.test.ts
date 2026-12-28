import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import { planTurn } from '../../../src/core/fight/bot.ts';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, slot } from '../state/testCampaign.ts';
import { arena, withClaw, withSkill } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const CHARGE: AttackChoice = { kind: 'monster', skill: 0 };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

const goat = (state: GameState) => fightOf(state).fighters[1] ?? fail();
const hero = (state: GameState) => fightOf(state).fighters[0] ?? fail();

function fail(): never {
  throw new Error('missing');
}

function goatFight(heroAt: { x: number; y: number }): GameState {
  const state = withClaw(arena(), { effect: 'charge', distance: 8, affects: 'everyone' });
  return play(
    state,
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: heroAt, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 5, y: 0 }, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 1, fighter_2: 20 }, at: 1, reason: '' },
  );
}

const charge = (target: { x: number; y: number }, face = 20): Action => ({
  type: 'attack',
  fighter: 'fighter_2',
  choice: CHARGE,
  target,
  face,
  at: 2,
  reason: 'Embestida',
});

describe('charging (Mechanics 5.8, 5.15)', () => {
  it('runs straight where it faces and strikes the first one in the way', () => {
    const state = play(goatFight({ x: 1, y: 0 }), charge({ x: 1, y: 0 }));
    expect(goat(state).tile).toEqual({ x: 2, y: 0 });
    expect(goat(state).facing).toBe('left');
    expect(fighterHealth(state, hero(state)).current).toBeLessThan(
      fighterHealth(goatFight({ x: 1, y: 0 }), hero(goatFight({ x: 1, y: 0 }))).current,
    );
    expect(
      play(state, { type: 'moveFighter', fighter: 'fighter_2', to: { x: 2, y: 1 }, free: false }),
    ).toBe(state);
  });

  it('takes a monster only where it faces, but a character any way it touches', () => {
    const aside = goatFight({ x: 5, y: 3 });
    expect(play(aside, charge({ x: 5, y: 3 }))).toBe(aside);
    const state = play(
      withSkill({ effect: 'charge', distance: 4 }),
      { type: 'touchSlot', slot: slot('bank', 1) },
      { type: 'touchSlot', slot: slot('weaponGems', 0, 1) },
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 0 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 2, y: 3 }, free: true },
      { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
      {
        type: 'attack',
        fighter: 'fighter_1',
        choice: { kind: 'weapon', weapon: 0, skill: 1 },
        target: { x: 2, y: 3 },
        face: 20,
        at: 2,
        reason: '',
      },
    );
    expect(hero(state).tile).toEqual({ x: 2, y: 2 });
    expect(hero(state).facing).toBe('down');
  });

  it('only charges before moving', () => {
    const moved = play(goatFight({ x: 1, y: 0 }), {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 4, y: 0 },
      free: false,
    });
    expect(play(moved, charge({ x: 1, y: 0 }))).toBe(moved);
  });

  it('crashes into a wall and loses its next turn', () => {
    const state = play(goatFight({ x: 1, y: 3 }), charge({ x: 0, y: 0 }));
    expect(goat(state).tile).toEqual({ x: 0, y: 0 });
    const next = play(
      state,
      { type: 'endTurn' },
      { type: 'endTurn' },
      { type: 'rollInitiative', faces: { fighter_1: 1, fighter_2: 20 }, at: 3, reason: '' },
    );
    expect(fightOf(next).round).toBe(2);
    expect(
      play(next, { type: 'moveFighter', fighter: 'fighter_2', to: { x: 1, y: 0 }, free: false }),
    ).toBe(next);
    expect(play(next, { type: 'turnFighter', fighter: 'fighter_2', facing: 'down' })).toBe(next);
    expect(planTurn(next, fightOf(next), next.maps.field ?? fail())).toMatchObject({
      move: null,
      attack: null,
    });
  });

  it('makes the bot step out of a charger’s lanes instead of waiting in one', () => {
    const state = play(
      withClaw(arena(), { effect: 'charge', distance: 8, affects: 'everyone' }),
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 0 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 5, y: 0 }, free: true },
      { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    );
    const plan = planTurn(state, fightOf(state), state.maps.field ?? fail());
    const end = plan.move ?? hero(state).tile;
    expect(end.y !== 0 && end.x !== 5).toBe(true);
  });

  it('is only used by the bot with a foe in its lane; otherwise it lines up facing one', () => {
    const inLane = goatFight({ x: 1, y: 0 });
    expect(planTurn(inLane, fightOf(inLane), inLane.maps.field ?? fail())).toMatchObject({
      move: null,
      attack: { choice: CHARGE },
    });
    const aside = goatFight({ x: 1, y: 3 });
    const plan = planTurn(aside, fightOf(aside), aside.maps.field ?? fail());
    expect(plan.attack).toBeNull();
    expect(plan.move && (plan.move.x === 1 || plan.move.y === 3)).toBe(true);
    const lined = play(
      aside,
      { type: 'moveFighter', fighter: 'fighter_2', to: plan.move ?? fail(), free: false },
      { type: 'turnFighter', fighter: 'fighter_2', facing: plan.facing ?? fail() },
    );
    const aimed = {
      ...fightOf(lined),
      round: 2,
      fighters: fightOf(lined).fighters.map((each) => ({ ...each, moved: 0, acted: false })),
    };
    expect(planTurn(lined, aimed, lined.maps.field ?? fail()).attack?.choice).toEqual(CHARGE);
  });
});
