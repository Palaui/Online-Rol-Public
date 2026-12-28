import { describe, expect, it } from 'vitest';
import { createMachineRunner } from '../../server/machineRunner.ts';
import type { Action } from '../../src/core/state/actions.ts';

const MOVE: Action = { type: 'moveFighter', fighter: 'fighter_2', to: { x: 1, y: 0 }, free: false };
const END: Action = { type: 'endTurn' };
const ROLL: Action = { type: 'rollInitiative', faces: {}, at: 0, reason: '' };

function clock() {
  const queue: (() => void)[] = [];
  return {
    schedule: (_wait: number, then: () => void) => {
      queue.push(then);
      return () => {
        const at = queue.indexOf(then);
        if (at >= 0) {
          queue.splice(at, 1);
        }
      };
    },
    tick: () => queue.shift()?.(),
    waiting: () => queue.length,
  };
}

describe('the videogame machine (videogame playtest: the initiative stuck at round 11)', () => {
  it('plans again when a step is refused because a player acted in between', () => {
    const time = clock();
    const done: Action[] = [];
    let stale = true;
    const runner = createMachineRunner({
      awake: () => true,
      plan: () => (stale ? [[MOVE], [END]] : [[ROLL]]),
      perform: (_campaign, action) => {
        if (action === END && stale) {
          stale = false;
          return false;
        }
        done.push(action);
        return true;
      },
      pause: 700,
      movePause: 600,
      schedule: time.schedule,
    });
    runner.wake('campaign');
    time.tick();
    runner.wake('campaign');
    time.tick();
    expect(time.waiting()).toBe(1);
    time.tick();
    expect(done).toEqual([MOVE, ROLL]);
    runner.stop();
    expect(time.waiting()).toBe(0);
  });

  it('stays asleep outside the videogame', () => {
    const time = clock();
    const runner = createMachineRunner({
      awake: () => false,
      plan: () => [[ROLL]],
      perform: () => true,
      pause: 700,
      movePause: 600,
      schedule: time.schedule,
    });
    runner.wake('campaign');
    expect(time.waiting()).toBe(0);
  });
});

describe('the machine waits for a foe to walk (Season 26, answer 821 A)', () => {
  it('waits the move pause plus the walk before the next step', () => {
    const waits: number[] = [];
    const runner = createMachineRunner({
      awake: () => true,
      plan: () => [[MOVE], [END]],
      perform: () => true,
      pause: 700,
      movePause: 600,
      walkPause: (_campaign, step) => (step.includes(MOVE) ? 1200 : 0),
      schedule: (wait, then) => {
        waits.push(wait);
        if (waits.length < 3) {
          then();
        }
        return () => {};
      },
    });
    runner.wake('campaign');
    expect(waits.slice(0, 2)).toEqual([700, 1800]);
    runner.stop();
  });
});
