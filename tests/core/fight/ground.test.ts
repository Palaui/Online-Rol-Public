import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import { FIRE_DAMAGE, withGround, withGroundExpired } from '../../../src/core/fight/ground.ts';
import { movementLeft } from '../../../src/core/fight/stride.ts';
import type { GemTrait } from '../../../src/core/gems/gems.ts';
import { terrainAt } from '../../../src/core/map/battleMap.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, skillGem } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const STRIKE: AttackChoice = { kind: 'weapon', weapon: 0, skill: null };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

function marking(trait: GemTrait): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  const mark = { ...skillGem('mark', 'weaponPassive', {}), trait };
  return play(
    {
      ...base,
      gems: { ...base.gems, mark },
      monsters: Object.fromEntries(
        Object.entries(base.monsters).map(([id, monster]) => [
          id,
          { ...monster, adjust: { health: 40 } },
        ]),
      ),
      characters: {
        [HERO]: {
          ...hero,
          weapons: [
            { kind: 'weapon', weapon: 'sword', gems: [{ kind: 'gem', gem: 'mark' }, null] },
            null,
          ],
        },
      },
    },
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 2, y: 2 }, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    {
      type: 'attack',
      fighter: 'fighter_1',
      choice: STRIKE,
      target: { x: 2, y: 2 },
      face: 20,
      at: 2,
      reason: '',
    },
  );
}

describe('ground left by a blow (answers 523 A, 528 A, 529 A)', () => {
  it('turns struck floor into rubble that is hard to cross, gone two rounds later', () => {
    const struck = marking('quake');
    const field = struck.maps.field;
    if (!field) {
      throw new Error('no field');
    }
    expect(terrainAt(field, { x: 2, y: 2 })).toBe('difficult');
    const round = fightOf(struck).round;
    expect(withGroundExpired(field, round + 2).scorched).toBeDefined();
    expect(withGroundExpired(field, round + 3).scorched).toBeUndefined();
    const fight = fightOf(struck);
    const last: GameState = {
      ...struck,
      maps: { ...struck.maps, field: withGround(field, [{ x: 2, y: 2 }], 'rubble', round) },
      fight: { ...fight, turn: fight.order.length - 1 },
    };
    expect(play(last, { type: 'endTurn' }).maps.field?.scorched).toBeUndefined();
  });

  it('is cleared when the fight ends', () => {
    const struck = marking('quake');
    expect(
      play(struck, { type: 'endFight', pieces: [], rolls: [] }).maps.field?.scorched,
    ).toBeUndefined();
  });

  it('burns whoever ends a turn standing in fire', () => {
    const base = marking('burn');
    const map = base.maps.field;
    if (!map) {
      throw new Error('no field');
    }
    const lit = {
      ...base,
      maps: { ...base.maps, field: withGround(map, [{ x: 1, y: 2 }], 'fire', 9) },
    };
    const burnt = play(lit, { type: 'endTurn' });
    const hero = (state: GameState) =>
      fightOf(state).fighters.find((each) => each.id === 'fighter_1');
    const before = hero(lit);
    const after = hero(burnt);
    if (!before || !after) {
      throw new Error('no hero');
    }
    expect(fighterHealth(lit, before).current - fighterHealth(burnt, after).current).toBe(
      FIRE_DAMAGE,
    );
  });

  it('chills whoever it hurts: 2 less movement on their next turn', () => {
    const struck = marking('frost');
    const wolf = fightOf(struck).fighters.find((each) => each.id === 'fighter_2');
    const plain = marking('daze');
    const calm = fightOf(plain).fighters.find((each) => each.id === 'fighter_2');
    if (!wolf || !calm) {
      throw new Error('no wolf');
    }
    expect(struck.maps.field && terrainAt(struck.maps.field, { x: 2, y: 2 })).toBe('difficult');
    expect(wolf.chilledRound).toBe(fightOf(struck).round);
    expect(movementLeft(struck, wolf)).toBe(
      movementLeft(struck, { ...wolf, chilledRound: -1 }) - 2,
    );
  });
});

function mage(skill: Parameters<typeof skillGem>[2], trait?: GemTrait, wolves = 1): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  const spell = { ...skillGem('spell', 'skill', skill), ...(trait ? { trait } : {}) };
  return play(
    {
      ...base,
      gems: { ...base.gems, spell },
      monsters: Object.fromEntries(
        Object.entries(base.monsters).map(([id, monster]) => [
          id,
          { ...monster, adjust: { health: 40 } },
        ]),
      ),
      characters: {
        [HERO]: {
          ...hero,
          weapons: [
            { kind: 'weapon', weapon: 'sword', gems: [{ kind: 'gem', gem: 'spell' }, null] },
            null,
          ],
        },
      },
    },
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: wolves }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 0 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 2, y: 2 }, free: true },
    ...(wolves > 1
      ? ([
          { type: 'moveFighter', fighter: 'fighter_3', to: { x: 4, y: 2 }, free: true },
          { type: 'moveFighter', fighter: 'fighter_4', to: { x: 5, y: 4 }, free: true },
        ] as const)
      : []),
    ...(wolves > 3
      ? ([{ type: 'moveFighter', fighter: 'fighter_5', to: { x: 5, y: 1 }, free: true }] as const)
      : []),
    {
      type: 'rollInitiative',
      faces: Object.fromEntries(
        Array.from({ length: wolves + 1 }, (_, at) => [`fighter_${at + 1}`, at === 0 ? 20 : 1]),
      ),
      at: 1,
      reason: '',
    },
  );
}

const cast = (state: GameState, skill: number | null, target = { x: 2, y: 2 }) =>
  play(state, {
    type: 'attack',
    fighter: 'fighter_1',
    choice: { kind: 'weapon', weapon: 0, skill },
    target,
    face: 20,
    at: 2,
    reason: '',
  });

describe('mage staffs (answers 528 A, 529 A and the third staff)', () => {
  it('leave fire all over a fire ball’s blast', () => {
    const blasted = cast(mage({ area: 'blast', size: 1, range: 6 }, 'burn'), 0);
    expect(Object.keys(blasted.maps.field?.scorched ?? {})).toHaveLength(9);
  });

  it('only chill with the spell, never with the plain arcane missile', () => {
    const near = play(mage({ range: 6 }, 'frost'), {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 1, y: 2 },
      free: true,
    });
    const missile = cast(near, null);
    const wolf = (state: GameState) =>
      fightOf(state).fighters.find((each) => each.id === 'fighter_2');
    const before = wolf(near);
    const after = wolf(missile);
    if (!before || !after) {
      throw new Error('no wolf');
    }
    expect(fighterHealth(missile, after).current).toBeLessThan(fighterHealth(near, before).current);
    expect(after.chilledRound).toBeUndefined();
    expect(wolf(cast(near, 0))?.chilledRound).toBeDefined();
  });

  it('send lightning on to two more foes near the last one struck', () => {
    const state = mage({ area: 'chain', range: 6 }, undefined, 3);
    const struck = cast(state, 0);
    const hurt = (id: string) => {
      const before = fightOf(state).fighters.find((each) => each.id === id);
      const after = fightOf(struck).fighters.find((each) => each.id === id);
      return before && after
        ? fighterHealth(state, before).current - fighterHealth(struck, after).current
        : 0;
    };
    for (const id of ['fighter_2', 'fighter_3', 'fighter_4']) {
      expect([id, hurt(id) > 0]).toEqual([id, true]);
    }
  });

  it('jump to one foe more in a storm', () => {
    const indoor = mage({ area: 'chain', range: 6 }, undefined, 4);
    const field = indoor.maps.field;
    if (!field) {
      throw new Error('no field');
    }
    const calm: GameState = {
      ...indoor,
      maps: { ...indoor.maps, field: { ...field, style: 'plains' } },
    };
    const stormy = reduce(calm, { type: 'setWeather', weather: 'storm' });
    const hurt = (before: GameState) => {
      const after = cast(before, 0);
      return fightOf(after).fighters.filter((each) => {
        const was = fightOf(before).fighters.find((one) => one.id === each.id);
        return (
          each.side === 'foes' &&
          was &&
          fighterHealth(after, each).current < fighterHealth(before, was).current
        );
      }).length;
    };
    expect(hurt(calm)).toBe(3);
    expect(hurt(stormy)).toBe(4);
  });
});
