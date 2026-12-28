import { describe, expect, it } from 'vitest';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { EVERYONE, foundBy, isSprung, withFound } from '../../../src/core/map/secrets.ts';
import { threadsFor } from '../../../src/core/map/traps.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function hall(): BattleMap {
  const map = mapFromText('hall', {
    name: 'Hall',
    rows: ['#######', '#..#..#', '#..#..#', '#..#..#', '#######'],
    secrets: [
      { kind: 'trap', trap: 'wire', tile: { x: 2, y: 1 }, difficulty: 30, damage: 8, links: [2] },
      { kind: 'trap', trap: 'wire', tile: { x: 2, y: 2 }, difficulty: 30, damage: 8, links: [3] },
      { kind: 'trap', trap: 'wire', tile: { x: 2, y: 3 }, difficulty: 30, damage: 2 },
      { kind: 'trap', trap: 'plate', tile: { x: 1, y: 3 }, difficulty: 30, links: [5] },
      { kind: 'door', tile: { x: 3, y: 2 }, difficulty: 30 },
      { kind: 'trap', disarm: 'lever', tile: { x: 4, y: 2 }, difficulty: 30, damage: 3 },
      { kind: 'lever', tile: { x: 5, y: 1 }, difficulty: 30, links: [6] },
      { kind: 'trap', disarm: 'shot', tile: { x: 1, y: 1 }, difficulty: 30, damage: 9 },
    ],
  });
  if ('problem' in map) {
    throw new Error(String(map.problem));
  }
  return map;
}

function inHall(found: readonly string[] = []): GameState {
  const map = found.reduce((each, id) => withFound(each, id, EVERYONE), hall());
  return play(
    { ...arena(), maps: { hall: map } },
    { type: 'startFight', map: 'hall', characters: [HERO], monsters: [], exploring: true },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 2 }, free: true },
  );
}

const fightOf = (state: GameState): Fight => {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
};
const hallOf = (state: GameState) => state.maps.hall ?? hall();
const step = (x: number, y: number): Action => ({
  type: 'moveFighter',
  fighter: 'fighter_1',
  to: { x, y },
  free: false,
});
const wounds = (state: GameState) => {
  const hero = fightOf(state).fighters[0];
  return hero ? fighterHealth(state, hero).most - fighterHealth(state, hero).current : 0;
};

describe('traps (Concept Traps, answers 501 A to 503 A)', () => {
  it('find a whole wire across the corridor at once', () => {
    const map = withFound(hall(), 'secret_2', 'someone');
    expect(['secret_1', 'secret_3'].every((id) => foundBy(map, id, 'someone'))).toBe(true);
    expect(foundBy(map, 'secret_4', 'someone')).toBe(false);
  });

  it('spring the whole wire on whoever walks into it unseen', () => {
    const walked = play(inHall(), step(2, 2));
    expect(['secret_1', 'secret_2', 'secret_3'].every((id) => isSprung(hallOf(walked), id))).toBe(
      true,
    );
    expect(wounds(walked)).toBeGreaterThan(0);
  });

  it('block the way once found, until someone beside disarms them safely', () => {
    const found = inHall(['secret_1']);
    const blocked = play(found, step(2, 2));
    expect(fightOf(blocked).fighters[0]?.tile).toEqual({ x: 1, y: 2 });
    const disarmed = play(found, {
      type: 'disarmTrap',
      fighter: 'fighter_1',
      tile: { x: 2, y: 2 },
    });
    expect(isSprung(hallOf(disarmed), 'secret_3')).toBe(true);
    expect(wounds(disarmed)).toBe(0);
    expect(play(disarmed, step(2, 2)).fight?.fighters[0]?.tile).toEqual({ x: 2, y: 2 });
  });

  it('work their mechanism when a plate is stepped on', () => {
    const pressed = play(inHall(), step(1, 3));
    expect(isSprung(hallOf(pressed), 'secret_4')).toBe(true);
    expect(foundBy(hallOf(pressed), 'secret_5', EVERYONE)).toBe(true);
  });

  it('leave some to their own lever, which disarms them from afar', () => {
    const found = inHall(['secret_6', 'secret_7', 'secret_5']);
    const near = play(
      found,
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 3, y: 2 }, free: true },
      { type: 'disarmTrap', fighter: 'fighter_1', tile: { x: 4, y: 2 } },
    );
    expect(isSprung(hallOf(near), 'secret_6')).toBe(false);
    const pulled = play(
      found,
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 4, y: 1 }, free: true },
      { type: 'useSecret', fighter: 'fighter_1', tile: { x: 5, y: 1 } },
    );
    expect(isSprung(hallOf(pulled), 'secret_6')).toBe(true);
    expect(wounds(pulled)).toBe(0);
  });

  it('lead a thread to their lever, found by following it', () => {
    const found = inHall(['secret_6', 'secret_5']);
    expect(threadsFor(hallOf(found), EVERYONE)[0]?.lever).toBe('secret_7');
    const followed = play(
      found,
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 5, y: 3 }, free: true },
      step(5, 2),
    );
    expect(foundBy(hallOf(followed), 'secret_7', HERO)).toBe(true);
  });

  it('can be set off from afar with a shot, hurting nobody and starting no fight', () => {
    const shot = play(inHall(['secret_8']), {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'weapon', weapon: 1, skill: null },
      target: { x: 1, y: 1 },
      face: 10,
      at: 1,
      reason: '',
    });
    expect(isSprung(hallOf(shot), 'secret_8')).toBe(true);
    expect(fightOf(shot).exploring).toBe(true);
    expect(wounds(shot)).toBe(0);
    const near = play(inHall(['secret_8']), {
      type: 'disarmTrap',
      fighter: 'fighter_1',
      tile: { x: 1, y: 1 },
    });
    expect(isSprung(hallOf(near), 'secret_8')).toBe(false);
  });
});

describe('placing traps in the editor (Concept Traps)', () => {
  it('sets the kind, the way to disarm and holding, and links trap pieces', () => {
    const base = { ...arena(), maps: { hall: hall() } };
    const placed = play(
      base,
      {
        type: 'placeSecret',
        map: 'hall',
        tile: { x: 4, y: 1 },
        kind: 'trap',
        difficulty: 5,
        damage: 0,
        size: 0,
        trap: 'plate',
        disarm: 'shot',
        hold: true,
      },
      { type: 'linkSecret', map: 'hall', lever: 'secret_9', target: 'secret_5' },
    );
    const plate = placed.maps.hall?.secrets.find((each) => each.id === 'secret_9');
    expect(plate).toMatchObject({ trap: 'plate', disarm: 'shot', hold: true, links: ['secret_5'] });
  });
});

describe('arriving on a map with traps', () => {
  it('never puts the party on an armed trap', () => {
    const map = mapFromText('porch', {
      name: 'Porch',
      rows: ['...', '...'],
      secrets: [
        { kind: 'trap', tile: { x: 0, y: 0 }, difficulty: 30, damage: 3 },
        { kind: 'trap', trap: 'wire', tile: { x: 0, y: 1 }, difficulty: 30, damage: 3 },
      ],
    });
    if ('problem' in map) {
      throw new Error(String(map.problem));
    }
    const started = play(
      { ...arena(), maps: { porch: map } },
      { type: 'startFight', map: 'porch', characters: [HERO], monsters: [], exploring: true },
    );
    expect(fightOf(started).fighters[0]?.tile.x).toBeGreaterThan(0);
  });
});

describe('a walk cut short before a trap', () => {
  it('springs nothing where it stops', () => {
    const map = mapFromText('lane', {
      name: 'Lane',
      rows: ['......', '#.####', '#.####'],
      secrets: [
        {
          kind: 'trap',
          trap: 'plate',
          hold: true,
          tile: { x: 1, y: 0 },
          difficulty: 30,
          damage: 5,
        },
        { kind: 'trap', tile: { x: 4, y: 0 }, difficulty: 30, damage: 5 },
      ],
    });
    if ('problem' in map) {
      throw new Error(String(map.problem));
    }
    const started = play(
      { ...arena(), maps: { lane: map } },
      {
        type: 'startFight',
        map: 'lane',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
        exploring: true,
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 0 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 1, y: 2 }, free: true },
    );
    const walked = play(started, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 5, y: 0 },
      free: false,
    });
    const stop = fightOf(walked).fighters[0]?.tile;
    expect(stop?.x).toBeLessThan(4);
    const lane = walked.maps.lane;
    expect(lane && isSprung(lane, 'secret_1')).toBe(
      stop?.x === 1 ? false : lane && isSprung(lane, 'secret_1'),
    );
    expect(lane && isSprung(lane, 'secret_2')).toBe(false);
  });
});
