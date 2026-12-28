import { describe, expect, it } from 'vitest';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import type { Gem, GemTrait, Skill } from '../../../src/core/gems/gems.ts';
import { tileKey } from '../../../src/core/map/battleMap.ts';
import { inSight } from '../../../src/core/map/pathing.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, skillGem } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

function holding(skill: Partial<Skill>, bonus: Gem['bonus'], trait?: GemTrait): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  const cast = skillGem('cast', 'skill', skill, bonus);
  const item: Gem = {
    ...skillGem('item', 'consumable', {}),
    casts: 'cast',
    ...(trait ? { trait } : {}),
  };
  return play(
    {
      ...base,
      gems: { ...base.gems, cast, item },
      monsters: Object.fromEntries(
        Object.entries(base.monsters).map(([id, monster]) => [
          id,
          { ...monster, adjust: { health: 40 } },
        ]),
      ),
      characters: { [HERO]: { ...hero, bank: [{ kind: 'gem', gem: 'item' }, null] } },
    },
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 0 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
  );
}

const use = (state: GameState, target: { x: number; y: number }) =>
  play(state, {
    type: 'attack',
    fighter: 'fighter_1',
    choice: { kind: 'bank', slot: 0 },
    target,
    face: 20,
    at: 2,
    reason: '',
  });

const BLAST = { effect: 'damage', area: 'blast', size: 1, range: 4, affects: 'everyone' } as const;

describe('consumables from the alchemy table (answers 569 A, 583 A)', () => {
  it('a fire grenade burns where it lands and leaves the ground on fire', () => {
    const before = holding(BLAST, { damage: 4 }, 'burn');
    const after = use(before, { x: 3, y: 2 });
    const wolf = (state: GameState) =>
      fightOf(state).fighters.find((each) => each.id === 'fighter_2');
    const was = wolf(before);
    const now = wolf(after);
    expect(
      was && now && fighterHealth(after, now).current < fighterHealth(before, was).current,
    ).toBe(true);
    expect(after.maps.field?.scorched?.[tileKey({ x: 3, y: 2 })]?.kind).toBe('fire');
    expect(after.characters[HERO]?.bank[0]).toBeNull();
  });

  it('a smoke bomb hurts nobody and hides what is behind its cloud', () => {
    const before = holding({ ...BLAST, effect: 'cloud' }, {}, 'smoke');
    const after = use(before, { x: 2, y: 1 });
    const map = after.maps.field;
    expect(map?.scorched?.[tileKey({ x: 2, y: 1 })]?.kind).toBe('smoke');
    const wolf = fightOf(after).fighters.find((each) => each.id === 'fighter_2');
    expect(wolf && fighterHealth(after, wolf).current).toBe(
      wolf && fighterHealth(before, wolf).current,
    );
    expect(map && inSight(map, { x: 0, y: 0 }, { x: 4, y: 2 })).toBe(false);
  });

  it('an antidote takes the bad states off whoever drinks it', () => {
    const before = holding(
      { effect: 'cleanse', area: 'single', affects: 'allies', range: null },
      {},
    );
    const chilled: GameState = {
      ...before,
      fight: {
        ...fightOf(before),
        fighters: fightOf(before).fighters.map((each) =>
          each.id === 'fighter_1'
            ? { ...each, chilledRound: 5, rootedRound: 5, marked: true }
            : each,
        ),
      },
    };
    const after = use(chilled, { x: 0, y: 0 });
    const hero = fightOf(after).fighters.find((each) => each.id === 'fighter_1');
    expect(hero?.chilledRound).toBeUndefined();
    expect(hero?.rootedRound).toBeUndefined();
    expect(hero?.marked).toBeUndefined();
  });
});
