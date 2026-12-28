import { describe, expect, it } from 'vitest';
import { scenarioOf, scenarioStart } from '../../../src/content/fightScenarios.ts';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { currentFighter, WAITING_FOR_INITIATIVE } from '../../../src/core/fight/fight.ts';
import { WALK_STEP_MILLISECONDS } from '../../../src/core/map/pathing.ts';
import {
  type MachineWords,
  machineActions,
  machineSteps,
  masterDue,
  walkMilliseconds,
} from '../../../src/core/online/machine.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const WORDS: MachineWords = {
  initiative: 'Iniciativa',
  loot: 'Botí',
  bareHands: 'Mans',
  attack: (attack, targets) => `${attack} → ${targets}`,
};

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const steady = () => 0.5;

function fighting(): GameState {
  return play(
    { ...arena(), playMode: 'videogame' },
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
  );
}

describe('the machine as the master of a videogame campaign (Platforms 2.2)', () => {
  it('pauses after each move so the table sees where a foe goes', () => {
    const move: Action = {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 2, y: 3 },
      free: false,
    };
    const facing: Action = { type: 'turnFighter', fighter: 'fighter_2', facing: 'left' };
    const end: Action = { type: 'endTurn' };
    expect(machineSteps([move, facing, end])).toEqual([[move], [facing, end]]);
    expect(machineSteps([facing, move])).toEqual([[facing, move]]);
    expect(machineSteps([end])).toEqual([[end]]);
    expect(machineSteps([])).toEqual([]);
  });

  it('does nothing outside the videogame mode', () => {
    expect(machineActions({ ...fighting(), playMode: 'role' }, steady, 1, WORDS)).toEqual([]);
  });

  it('rolls the initiative, then plays the foes’ turns and leaves the party’s to them', () => {
    let state = fighting();
    expect(state.fight?.turn).toBe(WAITING_FOR_INITIATIVE);
    const [roll] = machineActions(state, steady, 1, WORDS);
    expect(roll).toMatchObject({ type: 'rollInitiative', reason: 'Iniciativa' });
    state = play(state, ...(roll ? [roll] : []));
    let foeTurns = 0;
    for (let step = 0; step < 6 && state.fight; step += 1) {
      const fight = state.fight;
      const actions = machineActions(state, steady, 2, WORDS);
      if (fight.turn === WAITING_FOR_INITIATIVE) {
        expect(actions[0]?.type).toBe('rollInitiative');
      } else if (currentFighter(fight)?.side === 'party') {
        expect(actions).toEqual([]);
        state = play(state, { type: 'endTurn' });
        continue;
      } else {
        expect(actions.at(-1)?.type).toBe('endTurn');
        foeTurns += 1;
      }
      state = play(state, ...actions);
    }
    expect(foeTurns).toBeGreaterThan(0);
  });

  it('turns a won fight into an exploration with the loot it rolled', () => {
    const state = fighting();
    const won: GameState = state.fight
      ? { ...state, fight: { ...state.fight, fighters: state.fight.fighters.slice(0, 1) } }
      : state;
    const [closing] = machineActions(won, steady, 3, WORDS);
    expect(closing?.type).toBe('endEncounter');
  });
});

describe('what the automatic master does next, the same online and alone (answer 806 A)', () => {
  it('rolls initiative for a fight that waits for it, then plays the foes on their turn', () => {
    const state = fighting();
    expect(state.fight?.turn).toBe(WAITING_FOR_INITIATIVE);
    expect(masterDue(state)).toEqual({ kind: 'initiative' });
    const rolled = play(state, {
      type: 'rollInitiative',
      faces: { fighter_1: 4, fighter_2: 18 },
      at: 0,
      reason: '',
    });
    expect(currentFighter(rolled.fight ?? fail())?.id).toBe('fighter_2');
    expect(masterDue(rolled)).toEqual({ kind: 'foeTurn' });
  });

  it('does nothing outside the videogame mode, where a person is the master', () => {
    expect(masterDue({ ...fighting(), playMode: 'role' })).toBeNull();
  });

  it('closes a fight once one side is down', () => {
    const state = fighting();
    const won: GameState = {
      ...state,
      fight: state.fight && {
        ...state.fight,
        fighters: state.fight.fighters.map((each) =>
          each.side === 'foes' ? { ...each, wounds: 999 } : each,
        ),
      },
    };
    expect(masterDue(won)).toEqual({ kind: 'close' });
  });
});

function fail(): never {
  throw new Error('no fight');
}

describe('the machine in a fight simulation (Season 25, answer 814 A)', () => {
  it('rolls the initiative and plays the foes of a role game, and leaves the end to the server', () => {
    const world = sampleCampaign();
    const scenario = scenarioOf('fight_goat_meadow');
    const started = scenario && scenarioStart(world, scenario, 'start');
    if (!started?.fight) {
      throw new Error('no simulation');
    }
    expect(masterDue(started)).toBeNull();
    expect(masterDue(started, true)).toEqual({ kind: 'initiative' });
    const party = started.fight.fighters.filter((each) => each.side === 'party');
    const lost = party.reduce(
      (state, fighter) =>
        fighter.source.kind === 'character'
          ? reduce(state, { type: 'hurt', character: fighter.source.id, amount: 999 })
          : state,
      started,
    );
    expect(masterDue(lost, true)).toEqual({ kind: 'close' });
    expect(machineActions(lost, () => 0.5, 0, WORDS, true)).toEqual([]);
  });
});

describe('how long a foe’s walk takes on screen (Season 26, answer 821 A)', () => {
  it('counts every tile of the path at the walking pace', () => {
    const scenario = scenarioOf('fight_arena_1');
    const started = scenario && scenarioStart(sampleCampaign(), scenario, 'start');
    const mover = started?.fight?.fighters.find((each) => each.side === 'foes');
    if (!started || !mover) {
      throw new Error('no fight');
    }
    const free = { x: mover.tile.x, y: mover.tile.y + 3 };
    const step = [{ type: 'moveFighter', fighter: mover.id, to: free, free: false } as const];
    expect(walkMilliseconds(started, step)).toBe(3 * WALK_STEP_MILLISECONDS);
    expect(walkMilliseconds(started, [{ type: 'endTurn' }])).toBe(0);
  });
});
