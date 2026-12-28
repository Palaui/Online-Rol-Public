import { describe, expect, it } from 'vitest';
import { fighterHealth, isStunned } from '../../../src/core/fight/fight.ts';
import { terrainAt } from '../../../src/core/map/battleMap.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { foundBy, isSprung } from '../../../src/core/map/secrets.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const HALL = mapFromText('hall', {
  name: 'Sala',
  rows: ['......', '......', '...#..', '......', '......'],
});
const place = (
  x: number,
  y: number,
  kind: 'door' | 'lever' | 'hanging' | 'trap' | 'chest' | 'mark',
  damage = 3,
  size = 0,
): Action => ({
  type: 'placeSecret',
  map: 'hall',
  tile: { x, y },
  kind,
  difficulty: 10,
  damage,
  size,
});
const idAt = (state: GameState, x: number, y: number) =>
  state.maps.hall?.secrets.find((each) => each.tile.x === x && each.tile.y === y)?.id ?? '';

function hall(...actions: Action[]): GameState {
  const base = arena();
  return play({ ...base, maps: { ...base.maps, hall: HALL } }, ...actions);
}

function explore(
  state: GameState,
  heroAt: { x: number; y: number },
  spots: string[] = [],
): GameState {
  return play(
    state,
    { type: 'placeFoe', map: 'hall', tile: { x: 5, y: 4 }, template: 'wolf' },
    { type: 'startFight', map: 'hall', characters: [HERO], monsters: [] },
    { type: 'moveFighter', fighter: 'fighter_1', to: heroAt, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    { type: 'endTurn', spots: Object.fromEntries(spots.map((id) => [id, 20])) },
    { type: 'endTurn' },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 2, reason: '' },
  );
}

describe('levers, hanging things and traps (Mechanics 6.6)', () => {
  it('lets whoever found a lever pull it from beside it, opening and dropping what it is linked to', () => {
    let state = hall(place(1, 1, 'lever'), place(3, 2, 'door'), place(4, 4, 'hanging', 3, 1));
    const lever = idAt(state, 1, 1);
    const door = idAt(state, 3, 2);
    const rock = idAt(state, 4, 4);
    state = play(
      state,
      { type: 'linkSecret', map: 'hall', lever, target: door },
      { type: 'linkSecret', map: 'hall', lever, target: rock },
    );
    expect(state.maps.hall?.secrets.find((each) => each.id === lever)?.links).toEqual([door, rock]);
    const unseen = explore(state, { x: 0, y: 0 });
    expect(play(unseen, { type: 'useSecret', fighter: 'fighter_1', tile: { x: 1, y: 1 } })).toBe(
      unseen,
    );
    const seen = explore(state, { x: 0, y: 0 }, [lever]);
    const pulled = play(seen, { type: 'useSecret', fighter: 'fighter_1', tile: { x: 1, y: 1 } });
    const map = pulled.maps.hall ?? HALL;
    expect(isSprung(map, lever)).toBe(true);
    expect(foundBy(map, door, 'anyone')).toBe(true);
    expect(isSprung(map, rock)).toBe(true);
    expect(terrainAt(map, { x: 4, y: 4 })).toBe('difficult');
    const wolf = pulled.fight?.fighters[1];
    expect(
      wolf && pulled.fight && isStunned({ ...pulled.fight, round: pulled.fight.round + 1 }, wolf),
    ).toBe(true);
    expect(wolf && fighterHealth(pulled, wolf).current).toBeLessThan(4);
  });

  it('remembers a found mark as read once someone touches it, so it stops standing out', () => {
    const state = hall(place(4, 4, 'mark'));
    const mark = idAt(state, 4, 4);
    const unseen = explore(state, { x: 0, y: 0 });
    const read = { type: 'readMark', fighter: 'fighter_1', tile: { x: 4, y: 4 } } as const;
    expect(play(unseen, read)).toBe(unseen);
    const seen = explore(state, { x: 0, y: 0 }, [mark]);
    const done = play(seen, read);
    expect(isSprung(done.maps.hall ?? HALL, mark)).toBe(true);
    expect(play(done, read)).toBe(done);
  });

  it('drops a found hanging thing when someone in reach strikes it', () => {
    const state = hall(place(5, 3, 'hanging', 2));
    const rock = idAt(state, 5, 3);
    const seen = explore(state, { x: 4, y: 3 }, [rock]);
    const struck = play(seen, {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'weapon', weapon: 0, skill: null },
      target: { x: 5, y: 3 },
      face: 1,
      at: 3,
      reason: '',
    });
    expect(struck.maps.hall && isSprung(struck.maps.hall, rock)).toBe(true);
    expect(struck.fight?.fighters[0]?.acted).toBe(true);
  });

  it('springs a hidden trap on whoever walks over it, and lets those who found it walk around', () => {
    const state = hall(place(1, 0, 'trap', 2));
    const trap = idAt(state, 1, 0);
    const walk = (to: { x: number; y: number }): Action => ({
      type: 'moveFighter',
      fighter: 'fighter_1',
      to,
      free: false,
    });
    const caught = play(explore(state, { x: 0, y: 0 }), walk({ x: 2, y: 0 }));
    expect(caught.fight?.fighters[0]?.tile).toEqual({ x: 1, y: 0 });
    expect(caught.maps.hall && isSprung(caught.maps.hall, trap)).toBe(true);
    const hero = caught.fight?.fighters[0];
    expect(hero && fighterHealth(caught, hero).current).toBe(6);
    const wary = explore(state, { x: 0, y: 0 }, [trap]);
    expect(play(wary, walk({ x: 2, y: 0 }))).toBe(wary);
    const around = play(wary, walk({ x: 1, y: 1 }));
    expect(around.fight?.fighters[0]?.tile).toEqual({ x: 1, y: 1 });
    expect(around.maps.hall && isSprung(around.maps.hall, trap)).toBe(false);
  });
});

describe('chests (Mechanics 6.6)', () => {
  const coin = { kind: 'gem', gem: 'coin' } as const;

  it('open from beside once found, spending the turn and putting what is inside in the spoils', () => {
    let state = hall(place(1, 1, 'chest'));
    const chest = idAt(state, 1, 1);
    state = play(state, { type: 'saveChest', map: 'hall', chest, contents: [coin, coin] });
    const unseen = explore(state, { x: 0, y: 0 });
    expect(play(unseen, { type: 'useSecret', fighter: 'fighter_1', tile: { x: 1, y: 1 } })).toBe(
      unseen,
    );
    const seen = explore(state, { x: 0, y: 0 }, [chest]);
    const opened = play(seen, { type: 'useSecret', fighter: 'fighter_1', tile: { x: 1, y: 1 } });
    expect(isSprung(opened.maps.hall ?? HALL, chest)).toBe(true);
    expect(opened.spoils).toEqual([coin, coin]);
    expect(opened.fight?.fighters[0]?.acted).toBe(true);
  });

  it('stays shut while a lever linked to it is not pulled, and the master can always open it', () => {
    let state = hall(place(1, 1, 'chest'), place(3, 3, 'lever'));
    const chest = idAt(state, 1, 1);
    const lever = idAt(state, 3, 3);
    state = play(
      state,
      { type: 'saveChest', map: 'hall', chest, contents: [coin] },
      { type: 'linkSecret', map: 'hall', lever, target: chest },
    );
    const seen = explore(state, { x: 0, y: 0 }, [chest]);
    expect(play(seen, { type: 'useSecret', fighter: 'fighter_1', tile: { x: 1, y: 1 } })).toBe(
      seen,
    );
    const pulled = play(explore(state, { x: 2, y: 2 }, [lever]), {
      type: 'useSecret',
      fighter: 'fighter_1',
      tile: { x: 3, y: 3 },
    });
    expect(foundBy(pulled.maps.hall ?? HALL, chest, 'anyone')).toBe(true);
    expect(isSprung(pulled.maps.hall ?? HALL, chest)).toBe(false);
    const forced = play(state, { type: 'openChest', map: 'hall', chest });
    expect(forced.spoils).toEqual([coin]);
    expect(play(forced, { type: 'openChest', map: 'hall', chest })).toBe(forced);
  });
});
