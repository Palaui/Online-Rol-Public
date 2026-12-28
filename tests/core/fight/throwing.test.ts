import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import { areaTiles } from '../../../src/core/fight/attackReach.ts';
import { type Fight, type Fighter, fighterHealth } from '../../../src/core/fight/fight.ts';
import { PLAIN_SKILL } from '../../../src/core/gems/gems.ts';
import type { Tile } from '../../../src/core/map/battleMap.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, skillGem } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const THROW: AttackChoice = { kind: 'weapon', weapon: 0, skill: 0 };
const RECALL: AttackChoice = { kind: 'weapon', weapon: 0, skill: 1 };
const WARP: AttackChoice = { kind: 'weapon', weapon: 0, skill: 2 };
const STAB: AttackChoice = { kind: 'weapon', weapon: 0, skill: null };
const FAR = { x: 5, y: 2 };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

const fighter = (state: GameState, id: string): Fighter =>
  fightOf(state).fighters.find((each) => each.id === id) ??
  (() => {
    throw new Error(id);
  })();

function spearFight(): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  const bound = (id: string, effect: 'throw' | 'recall' | 'warp', range: number | null) => ({
    ...skillGem(id, 'skill', { effect, range }),
    bound: true as const,
    fits: ['spear' as const],
  });
  const state: GameState = {
    ...base,
    gems: {
      ...base.gems,
      hurl: bound('hurl', 'throw', 5),
      fetch: bound('fetch', 'recall', null),
      blink: bound('blink', 'warp', null),
    },
    weapons: {
      ...base.weapons,
      javelin: {
        id: 'javelin',
        name: 'javelin',
        rarity: 2,
        baseAttack: 4,
        armourClassReduction: 0,
        gemSlots: 3,
        range: 2,
        icon: 'spear',
        evolutions: [],
        gems: ['hurl', 'fetch', 'blink'],
      },
    },
    characters: {
      [HERO]: {
        ...hero,
        weapons: [
          {
            kind: 'weapon',
            weapon: 'javelin',
            gems: [
              { kind: 'gem', gem: 'hurl' },
              { kind: 'gem', gem: 'fetch' },
              { kind: 'gem', gem: 'blink' },
            ],
          },
          null,
        ],
      },
    },
  };
  return play(
    state,
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 2 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: FAR, free: true },
    { type: 'moveFighter', fighter: 'fighter_3', to: { x: 2, y: 0 }, free: true },
    {
      type: 'rollInitiative',
      faces: { fighter_1: 20, fighter_2: 1, fighter_3: 1 },
      at: 1,
      reason: '',
    },
  );
}

const use = (choice: AttackChoice, target: Tile): Action => ({
  type: 'attack',
  fighter: 'fighter_1',
  choice,
  target,
  face: 20,
  at: 2,
  reason: '',
});

const ready = (state: GameState): GameState => {
  const fight = fightOf(state);
  return {
    ...state,
    fight: {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === 'fighter_1' ? { ...each, acted: false } : each,
      ),
    },
  };
};

describe('the returning spear (answers 518, 519 and 522 B)', () => {
  it('flies to a tile in sight, wounds who is there and stays stuck there', () => {
    const before = spearFight();
    const thrown = play(before, use(THROW, FAR));
    expect(fighter(thrown, 'fighter_1').thrown).toEqual({ weapon: 0, tile: FAR });
    expect(fighterHealth(thrown, fighter(thrown, 'fighter_2')).current).toBeLessThan(
      fighterHealth(before, fighter(before, 'fighter_2')).current,
    );
  });

  it('can only be called back or followed while it is out', () => {
    const thrown = ready(play(spearFight(), use(THROW, FAR)));
    expect(play(thrown, use(STAB, { x: 1, y: 2 }))).toBe(thrown);
    expect(play(spearFight(), use(RECALL, FAR))).toEqual(spearFight());
  });

  it('comes back in a straight line, wounding every foe on the way, and is in hand again', () => {
    const thrown = ready(play(spearFight(), use(THROW, FAR)));
    const lined = play(thrown, {
      type: 'moveFighter',
      fighter: 'fighter_3',
      to: { x: 2, y: 2 },
      free: true,
    });
    const back = play(lined, use(RECALL, FAR));
    expect(fighter(back, 'fighter_1').thrown).toBeUndefined();
    for (const id of ['fighter_2', 'fighter_3']) {
      expect(fighterHealth(back, fighter(back, id)).current).toBeLessThan(
        fighterHealth(lined, fighter(lined, id)).current,
      );
    }
  });

  it('takes its thrower to where it is, beside the foe it struck', () => {
    const thrown = ready(play(spearFight(), use(THROW, FAR)));
    const there = play(thrown, use(WARP, FAR));
    const tile = fighter(there, 'fighter_1').tile;
    expect(Math.max(Math.abs(tile.x - FAR.x), Math.abs(tile.y - FAR.y))).toBe(1);
    expect(fighter(there, 'fighter_1').thrown).toBeUndefined();
  });
});

describe('piercing bows (answer 523 A)', () => {
  it('pass through the nearest tile at each step of a slanted line, up to their reach', () => {
    const map = arena().maps.field;
    if (!map) {
      throw new Error('no field');
    }
    const weaponry = {
      key: 'w0s0',
      gem: null,
      name: '',
      baseAttack: 1,
      armourClassReduction: 0,
      range: 5,
      ranged: true,
      bonus: {},
      skill: { ...PLAIN_SKILL, area: 'ray' as const },
    };
    expect(areaTiles(map, { x: 0, y: 0 }, { x: 2, y: 1 }, weaponry)).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 2 },
      { x: 4, y: 2 },
    ]);
    expect(areaTiles(map, { x: 0, y: 2 }, { x: 1, y: 2 }, weaponry)).toEqual(
      [1, 2, 3, 4, 5].map((x) => ({ x, y: 2 })),
    );
  });
});

describe('throwing among friends', () => {
  it('never throws at a mate’s tile, and a throw that hits nobody shows no die in the log', () => {
    const base = spearFight();
    const hero = base.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const withMate = play(
      {
        ...base,
        fight: null,
        characters: { ...base.characters, mate: { ...hero, id: 'mate', name: 'Mate' } },
      },
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO, 'mate'],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_3', to: FAR, free: true },
      {
        type: 'rollInitiative',
        faces: { fighter_1: 20, fighter_2: 1, fighter_3: 1 },
        at: 1,
        reason: '',
      },
    );
    expect(play(withMate, use(THROW, { x: 3, y: 2 }))).toBe(withMate);
    const empty = play(withMate, use(THROW, { x: 2, y: 4 }));
    expect(fighter(empty, 'fighter_1').thrown?.tile).toEqual({ x: 2, y: 4 });
    expect(empty.log.at(-1)?.kind).toBe('skill_used');
  });
});
