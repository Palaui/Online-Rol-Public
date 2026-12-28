import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { distanceField } from '../../../src/core/map/pathing.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const FORD = ['.....,,.....', '.....~~.....', '.....~~.....', '.....~~.....', '.....~~.....'];
const NO_FORD = FORD.map((row) => row.replace(',,', '~~'));

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function riverFight(rows: readonly string[]): GameState {
  const base = arena();
  const started = play(
    {
      ...base,
      maps: { ...base.maps, river: mapFromText('river', { name: 'River', rows: [...rows] }) },
    },
    {
      type: 'startFight',
      map: 'river',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'rollInitiative', faces: { fighter_1: 1, fighter_2: 20 }, at: 1, reason: '' },
  );
  return play(
    started,
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 4 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 10, y: 4 }, free: true },
  );
}

function wolfWalks(state: GameState, turns: number): { x: number; y: number }[] {
  const steps: { x: number; y: number }[] = [];
  let now = state;
  for (let turn = 0; turn < turns; turn += 1) {
    const fight = now.fight;
    const map = fight && now.maps[fight.map];
    if (!fight || !map) {
      break;
    }
    const plan = planTurn(now, fight, map);
    if (plan.move) {
      now = play(now, { type: 'moveFighter', fighter: 'fighter_2', to: plan.move, free: true });
    }
    const wolf = now.fight?.fighters.find((each) => each.id === 'fighter_2');
    if (wolf) {
      steps.push(wolf.tile);
    }
  }
  return steps;
}

describe('foes plan their whole route (answer 453 A)', () => {
  it('measures the walk around water and over rough ground', () => {
    const map = mapFromText('river', { name: 'River', rows: FORD });
    const field = distanceField(map, [{ x: 0, y: 4 }], { blocked: [], crowded: [], crowdCost: 3 });
    expect(field.at({ x: 4, y: 4 })).toBe(4);
    expect(field.at({ x: 7, y: 4 })).toBeGreaterThan(10);
    expect(field.at({ x: 5, y: 2 })).toBe(Number.POSITIVE_INFINITY);
  });

  it('crosses the river by its one ford instead of waiting on the bank', () => {
    const steps = wolfWalks(riverFight(FORD), 8);
    expect(steps.some((tile) => tile.y === 0 && (tile.x === 5 || tile.x === 6))).toBe(true);
    const last = steps.at(-1);
    expect(last && Math.max(Math.abs(last.x - 1), Math.abs(last.y - 4))).toBeLessThanOrEqual(1);
  });

  it('stays put when nobody can be reached', () => {
    const state = riverFight(NO_FORD);
    const fight = state.fight;
    const map = state.maps.river;
    if (!fight || !map) {
      throw new Error('no fight');
    }
    expect(planTurn(state, fight, map).move).toBeNull();
  });

  it('bites from a nook so a packmate can come through a narrow passage', () => {
    const base = arena();
    const nook = mapFromText('nook', { name: 'Nook', rows: ['#.###', '.....', '#####'] });
    const started = play(
      { ...base, maps: { ...base.maps, nook } },
      {
        type: 'startFight',
        map: 'nook',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 2 }],
      },
      {
        type: 'rollInitiative',
        faces: { fighter_1: 1, fighter_2: 20, fighter_3: 19 },
        at: 1,
        reason: '',
      },
    );
    const placed = play(
      started,
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 1 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 1, y: 1 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_3', to: { x: 2, y: 1 }, free: true },
    );
    const fight = placed.fight;
    const map = placed.maps.nook;
    if (!fight || !map) {
      throw new Error('no fight');
    }
    const plan = planTurn(placed, fight, map);
    expect(plan.move).toEqual({ x: 1, y: 0 });
    expect(plan.attack?.target).toEqual({ x: 0, y: 1 });
  });
});
