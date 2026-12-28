import { describe, expect, it } from 'vitest';
import { weaponryOf } from '../../src/core/fight/attackChoices.ts';
import { beingOfFighter, type Fight, type Fighter } from '../../src/core/fight/fight.ts';
import type { Tile } from '../../src/core/map/battleMap.ts';
import { EVERYONE, foundBy, isSprung, PARTY } from '../../src/core/map/secrets.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { startedCampaign } from './startingParty.ts';

const LOOM = 'map_weavers_loom';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const fightOf = (state: GameState): Fight => {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
};
const loomOf = (state: GameState) => {
  const map = state.maps[LOOM];
  if (!map) {
    throw new Error('no loom');
  }
  return map;
};
const walk = (fighter: string, to: Tile): Action => ({
  type: 'moveFighter',
  fighter,
  to,
  free: false,
});
const tileOf = (state: GameState, fighter: string) =>
  fightOf(state).fighters.find((each) => each.id === fighter)?.tile;

function archer(state: GameState): { fighter: Fighter; weapon: number } {
  for (const fighter of fightOf(state).fighters) {
    const being = beingOfFighter(state, fighter);
    const weapon = being?.weapons.findIndex((_, index) => {
      const weaponry =
        being && weaponryOf(state, being, { kind: 'weapon', weapon: index, skill: null });
      return (weaponry?.range ?? 0) >= 2;
    });
    if (being && weapon !== undefined && weapon >= 0) {
      return { fighter, weapon };
    }
  }
  throw new Error('nobody shoots');
}

describe('El Teler sota el Roure (Concept Traps, answer 505 B)', () => {
  it('is a place with no foes, solved by mind and not by blows', () => {
    const start = play(startedCampaign(), {
      type: 'startFight',
      map: LOOM,
      characters: Object.keys(startedCampaign().characters),
      monsters: [],
      exploring: true,
    });
    expect(loomOf(start).foes).toEqual([]);
    const [a = 'fighter_1', b = 'fighter_2', c = 'fighter_3'] = fightOf(start).fighters.map(
      (each) => each.id,
    );
    const placed = play(
      start,
      ...fightOf(start).fighters.map(
        (each, index): Action => ({
          type: 'moveFighter',
          fighter: each.id,
          to: { x: 1 + index, y: 1 },
          free: true,
        }),
      ),
    );
    const wire = play(placed, walk(a, { x: 3, y: 6 }));
    expect(foundBy(loomOf(wire), 'secret_1', PARTY)).toBe(true);
    const past = play(
      wire,
      { type: 'disarmTrap', fighter: a, tile: { x: 3, y: 7 } },
      walk(a, { x: 3, y: 8 }),
    );
    expect(isSprung(loomOf(past), 'secret_1')).toBe(true);
    expect(tileOf(past, a)).toEqual({ x: 3, y: 8 });
    const lever = play(past, walk(a, { x: 7, y: 10 }), walk(a, { x: 1, y: 11 }), {
      type: 'useSecret',
      fighter: a,
      tile: { x: 0, y: 11 },
    });
    expect(isSprung(loomOf(lever), 'secret_2')).toBe(true);
    const shore = play(lever, walk(a, { x: 13, y: 2 }));
    const { fighter, weapon } = archer(shore);
    const shot = play(shore, walk(fighter.id, { x: 13, y: 1 }), {
      type: 'attack',
      fighter: fighter.id,
      choice: { kind: 'weapon', weapon, skill: null },
      target: { x: 13, y: 4 },
      face: 10,
      at: 1,
      reason: '',
    });
    expect(foundBy(loomOf(shot), 'secret_5', EVERYONE)).toBe(true);
    const held = play(shot, walk(b, { x: 19, y: 2 }), walk(c, { x: 23, y: 4 }));
    expect(foundBy(loomOf(held), 'secret_8', EVERYONE)).toBe(true);
    const inside = play(held, walk(a, { x: 24, y: 10 }), {
      type: 'useSecret',
      fighter: a,
      tile: { x: 25, y: 10 },
    });
    const freed = play(inside, walk(b, { x: 19, y: 1 }), walk(c, { x: 22, y: 3 }));
    expect(foundBy(loomOf(freed), 'secret_8', EVERYONE)).toBe(true);
    const opened = play(freed, walk(a, { x: 23, y: 11 }), {
      type: 'useSecret',
      fighter: a,
      tile: { x: 23, y: 12 },
    });
    expect(isSprung(loomOf(opened), 'secret_11')).toBe(true);
  });
});
