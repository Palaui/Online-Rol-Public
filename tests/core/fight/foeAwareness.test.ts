import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import { fightResult, isResting, withLooked } from '../../../src/core/fight/fight.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { roomOf, sameRoom } from '../../../src/core/map/rooms.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const ROOMS = ['......+......', '......#......', '......#......', '......#......'];

function rooms(foes: readonly { x: number; y: number }[], rows = ROOMS): GameState {
  const base = arena();
  const placed = play(
    {
      ...base,
      maps: { ...base.maps, rooms: mapFromText('rooms', { name: 'Rooms', rows: [...rows] }) },
    },
    ...foes.map((tile): Action => ({ type: 'placeFoe', map: 'rooms', tile, template: 'wolf' })),
    { type: 'startFight', map: 'rooms', characters: [HERO], monsters: [], exploring: true },
  );
  const hero = placed.fight?.fighters.find((each) => each.side === 'party');
  return play(
    placed,
    { type: 'moveFighter', fighter: hero?.id ?? '', to: { x: 0, y: 2 }, free: true },
    { type: 'beginCombat' },
  );
}

const foeAt = (state: GameState, x: number, y: number) =>
  state.fight?.fighters.find(
    (each) => each.side === 'foes' && each.tile.x === x && each.tile.y === y,
  );

describe('rooms (answer 455 A)', () => {
  it('are cut by walls and doors', () => {
    const map = mapFromText('rooms', { name: 'Rooms', rows: ROOMS });
    expect(sameRoom(map, { x: 0, y: 0 }, { x: 5, y: 3 })).toBe(true);
    expect(sameRoom(map, { x: 5, y: 0 }, { x: 7, y: 0 })).toBe(false);
    expect(roomOf(map, { x: 6, y: 0 })).toBe(-1);
  });
});

describe('who joins a fight (answer 455 A)', () => {
  it('brings in the foes of the party’s room and leaves those past a door asleep', () => {
    const combat = rooms([
      { x: 4, y: 0 },
      { x: 8, y: 0 },
    ]);
    const near = foeAt(combat, 4, 0);
    const beyond = foeAt(combat, 8, 0);
    expect(near && isResting(near)).toBe(false);
    expect(beyond && isResting(beyond)).toBe(true);
  });

  it('counts real steps, so a foe in sight across deep water stays out', () => {
    const rows = ['..~~......', '..~~......', '..~~......', '..~~......'];
    const combat = rooms(
      [
        { x: 4, y: 0 },
        { x: 0, y: 0 },
      ],
      rows,
    );
    const across = foeAt(combat, 4, 0);
    expect(across && isResting(across)).toBe(true);
  });

  it('remembers where it last saw the party', () => {
    const combat = rooms([{ x: 4, y: 0 }]);
    expect(foeAt(combat, 4, 0)?.lastSeen).toEqual({ x: 0, y: 2 });
  });
});

describe('a foe that sees nobody (answer 455 A)', () => {
  const rows = ['...#....', '...#....', '...#....', '........'];

  function hidden(lastSeen: { x: number; y: number } | null): GameState {
    const combat = rooms(
      [
        { x: 6, y: 0 },
        { x: 1, y: 3 },
      ],
      rows,
    );
    const fight = combat.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const fighters = fight.fighters.map((each) => {
      if (each.side === 'party') {
        return { ...each, tile: { x: 1, y: 0 } };
      }
      const { resting: _, lastSeen: __, ...awake } = each;
      return each.tile.x === 6
        ? { ...awake, ...(lastSeen ? { lastSeen } : {}) }
        : { ...each, wounds: 99 };
    });
    const order = fighters.map((each) => each.id);
    const foe = order.findIndex((id) => fighters.find((each) => each.id === id)?.tile.x === 6);
    return { ...combat, fight: { ...fight, fighters, order, turn: foe } };
  }

  it('walks to where it last saw the party instead of straight to it', () => {
    const state = hidden({ x: 6, y: 3 });
    const fight = state.fight;
    const map = state.maps.rooms;
    if (!fight || !map) {
      throw new Error('no fight');
    }
    const plan = planTurn(state, fight, map);
    expect(plan.move?.y).toBeGreaterThan(0);
  });

  it('waits when it has nowhere to look', () => {
    const state = hidden(null);
    const fight = state.fight;
    const map = state.maps.rooms;
    if (!fight || !map) {
      throw new Error('no fight');
    }
    expect(planTurn(state, fight, map).move).toBeNull();
  });

  it('forgets the spot once there and nobody is in sight', () => {
    const state = hidden({ x: 6, y: 1 });
    const fight = state.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const looked = withLooked(state, fight);
    expect(looked.fighters.find((each) => each.tile.x === 6)?.lastSeen).toBeUndefined();
  });
});

describe('a foe in the fight that sees nobody (answer 744 A)', () => {
  it('leaves the fight after three rounds, so the fight can end', () => {
    const combat = rooms([
      { x: 4, y: 0 },
      { x: 8, y: 0 },
    ]);
    const fight = combat.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    let state: GameState = {
      ...combat,
      fight: {
        ...fight,
        fighters: fight.fighters
          .filter((each) => !(each.tile.x === 4 && each.tile.y === 0))
          .map((each) => (each.tile.x === 8 ? { ...each, resting: false } : each)),
      },
    };
    for (let step = 0; step < 40 && state.fight && (state.fight.round ?? 0) < 5; step += 1) {
      const current = state.fight;
      state =
        current.turn < 0
          ? reduce(state, {
              type: 'rollInitiative',
              faces: Object.fromEntries(current.fighters.map((each) => [each.id, 10])),
              at: 0,
              reason: '',
            })
          : reduce(state, { type: 'endTurn' });
    }
    const far = foeAt(state, 8, 0);
    expect(far && isResting(far)).toBe(true);
    expect(state.fight && fightResult(state, state.fight)).toBe('won');
  });
});
