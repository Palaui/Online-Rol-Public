import { describe, expect, it } from 'vitest';
import type { Fight, Fighter } from '../../../src/core/fight/fight.ts';
import { fighterStates } from '../../../src/core/fight/states.ts';

const fighter: Fighter = {
  id: 'fighter_1',
  name: 'Llop',
  side: 'foes',
  source: { kind: 'monster', template: 'wolf' },
  tile: { x: 0, y: 0 },
  facing: 'left',
  wounds: 0,
  initiative: 0,
  moved: 0,
  acted: false,
  cooldowns: {},
  stunnedRound: 0,
};
const fight = { round: 3, fighters: [fighter] } as unknown as Fight;

describe('what a fighter is under, for the map and the cards', () => {
  it('is nothing for a fresh fighter', () => {
    expect(fighterStates(fight, fighter)).toEqual([]);
  });

  it('lists every state still in force, and forgets the ones gone by', () => {
    const many: Fighter = {
      ...fighter,
      stunnedRound: 3,
      rootedRound: 4,
      chilledRound: 2,
      prey: true,
      marked: true,
      hookedBy: 'fighter_2',
      taunt: 'fighter_2',
      reloading: { weapon: 0, round: 4 },
      thrown: { weapon: 0, tile: { x: 1, y: 1 } },
    };
    expect(fighterStates(fight, many)).toEqual([
      'stunned',
      'rooted',
      'prey',
      'hooked',
      'taunted',
      'reloading',
      'thrown',
    ]);
  });
});
