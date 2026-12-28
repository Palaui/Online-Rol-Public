import { describe, expect, it } from 'vitest';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import { matchingExit } from '../../../src/core/state/fightPlaces.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const room = (id: string) =>
  mapFromText(id, { name: id, rows: ['......', '......', '......', '......', '......'] });

function rooms(): GameState {
  const base = arena();
  return play(
    { ...base, maps: { ...base.maps, upper: room('upper'), lower: room('lower') } },
    { type: 'placeExit', map: 'upper', tile: { x: 1, y: 0 } },
    { type: 'placeExit', map: 'lower', tile: { x: 4, y: 4 } },
    { type: 'linkExit', map: 'upper', exit: 'exit_1', to: 'lower' },
    { type: 'linkExit', map: 'lower', exit: 'exit_1', to: 'upper' },
  );
}

const exploring = (state: GameState) =>
  play(
    state,
    { type: 'startFight', map: 'upper', characters: [HERO], monsters: [], exploring: true },
    { type: 'rollInitiative', faces: { fighter_1: 20 }, at: 1, reason: '' },
  );

describe('exits between maps (Mechanics 6.2)', () => {
  it('are placed on walkable tiles and lead to another map, written in the JSON', () => {
    const state = rooms();
    expect(state.maps.upper?.exits).toEqual([{ id: 'exit_1', tile: { x: 1, y: 0 }, to: 'lower' }]);
    expect(play(state, { type: 'linkExit', map: 'upper', exit: 'exit_1', to: 'upper' })).toBe(
      state,
    );
    const written = readMapText(mapToText(state.maps.upper ?? room('upper')));
    expect(typeof written !== 'string' && written.exits).toEqual([
      { tile: { x: 1, y: 0 }, to: 'lower' },
    ]);
  });

  it('take the whole party, while exploring, to the other map beside the exit back', () => {
    const state = exploring(rooms());
    expect(state.fight?.fighters[0]?.tile).toEqual({ x: 0, y: 0 });
    const through = play(state, { type: 'takeExit', fighter: 'fighter_1', tile: { x: 1, y: 0 } });
    expect(through.fight?.map).toBe('lower');
    expect(through.fight?.exploring).toBe(true);
    const tile = through.fight?.fighters[0]?.tile ?? { x: 0, y: 0 };
    expect(Math.max(Math.abs(tile.x - 4), Math.abs(tile.y - 4))).toBeLessThanOrEqual(1);
    const far = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 4, y: 4 },
      free: true,
    });
    expect(play(far, { type: 'takeExit', fighter: 'fighter_1', tile: { x: 1, y: 0 } })).toBe(far);
  });

  it('cannot be taken in the middle of a fight', () => {
    const state = play(
      rooms(),
      {
        type: 'startFight',
        map: 'upper',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    );
    expect(play(state, { type: 'takeExit', fighter: 'fighter_1', tile: { x: 1, y: 0 } })).toBe(
      state,
    );
  });
});

describe('hidden exits (Mechanics 6.6)', () => {
  const trapdoor = (state: GameState) =>
    play(state, { type: 'hideExit', map: 'upper', exit: 'exit_1', difficulty: 12 });

  it('are kept in the JSON and only the master sets them', () => {
    const state = trapdoor(rooms());
    expect(state.maps.upper?.exits[0]?.hidden).toBe(12);
    expect(
      trapdoor({ ...rooms(), profile: 'player' }).maps.upper?.exits[0]?.hidden,
    ).toBeUndefined();
    const written = readMapText(mapToText(state.maps.upper ?? room('upper')));
    expect(typeof written !== 'string' && written.exits?.[0]?.hidden).toBe(12);
    expect(
      play(state, { type: 'hideExit', map: 'upper', exit: 'exit_1', difficulty: 0 }).maps.upper
        ?.exits[0]?.hidden,
    ).toBeUndefined();
  });

  it('cannot be used until found with Perception, and once found it is open to the whole party', () => {
    const state = exploring(trapdoor(rooms()));
    expect(play(state, { type: 'takeExit', fighter: 'fighter_1', tile: { x: 1, y: 0 } })).toBe(
      state,
    );
    const missed = play(state, { type: 'endTurn', spots: { exit_1: 2 } });
    expect(missed.maps.upper?.found.exit_1).toBeUndefined();
    const seen = play(state, { type: 'endTurn', spots: { exit_1: 15 } });
    expect(seen.maps.upper?.found.exit_1).toEqual(['*']);
    const again = play(seen, {
      type: 'rollInitiative',
      faces: { fighter_1: 20 },
      at: 2,
      reason: '',
    });
    const through = play(again, { type: 'takeExit', fighter: 'fighter_1', tile: { x: 1, y: 0 } });
    expect(through.fight?.map).toBe('lower');
    expect(through.maps.upper?.found.exit_1).toContain('*');
  });
});

describe('two stairs between the same floors (Mechanics 6.2)', () => {
  const twoStairs = () => {
    const base = arena();
    const upstairs = { ...room('upper'), below: { map: 'lower', x: 0, y: 0 } };
    return play(
      { ...base, maps: { ...base.maps, upper: upstairs, lower: room('lower') } },
      { type: 'placeExit', map: 'lower', tile: { x: 0, y: 2 } },
      { type: 'placeExit', map: 'lower', tile: { x: 5, y: 2 } },
      { type: 'placeExit', map: 'upper', tile: { x: 0, y: 2 } },
      { type: 'placeExit', map: 'upper', tile: { x: 5, y: 2 } },
      { type: 'linkExit', map: 'lower', exit: 'exit_1', to: 'upper' },
      { type: 'linkExit', map: 'lower', exit: 'exit_2', to: 'upper' },
      { type: 'linkExit', map: 'upper', exit: 'exit_1', to: 'lower' },
      { type: 'linkExit', map: 'upper', exit: 'exit_2', to: 'lower' },
    );
  };

  it('bring the party up beside the stair that matches the one taken', () => {
    const below = play(
      twoStairs(),
      { type: 'startFight', map: 'lower', characters: [HERO], monsters: [], exploring: true },
      { type: 'rollInitiative', faces: { fighter_1: 20 }, at: 1, reason: '' },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 4, y: 2 }, free: true },
    );
    const up = play(below, { type: 'takeExit', fighter: 'fighter_1', tile: { x: 5, y: 2 } });
    expect(up.fight?.map).toBe('upper');
    const tile = up.fight?.fighters[0]?.tile ?? { x: 0, y: 0 };
    expect(Math.max(Math.abs(tile.x - 5), Math.abs(tile.y - 2))).toBeLessThanOrEqual(1);
  });

  it('match through the offset of a floor above', () => {
    const lower = room('lower');
    const upper = {
      ...room('upper'),
      below: { map: 'lower', x: 2, y: 1 },
      exits: [
        { id: 'a', tile: { x: 0, y: 0 }, to: 'lower' },
        { id: 'b', tile: { x: 3, y: 3 }, to: 'lower' },
      ],
    };
    expect(matchingExit(lower, upper, { x: 5, y: 4 })?.id).toBe('b');
    expect(
      matchingExit(
        upper,
        {
          ...lower,
          exits: [
            { id: 'c', tile: { x: 2, y: 1 }, to: 'upper' },
            { id: 'd', tile: { x: 5, y: 4 }, to: 'upper' },
          ],
        },
        { x: 3, y: 3 },
      )?.id,
    ).toBe('d');
  });
});
