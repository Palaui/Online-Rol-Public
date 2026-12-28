import { describe, expect, it } from 'vitest';
import type { Behaviour } from '../../../src/core/families/behaviourKinds.ts';
import { armedBehaviours, mindOf } from '../../../src/core/fight/behaviours.ts';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Skill } from '../../../src/core/gems/gems.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, withClaw } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const SECOND = 'hero_two';

function pack(behaviours: readonly Behaviour[] | undefined, claw?: Partial<Skill>): GameState {
  const base = claw ? withClaw(arena(), claw) : arena();
  const hero = base.characters[HERO];
  const wolf = base.monsters.wolf;
  if (!hero || !wolf) {
    throw new Error('no arena');
  }
  return {
    ...base,
    characters: { ...base.characters, [SECOND]: { ...hero, id: SECOND, name: 'Segon' } },
    monsterFamilies: {
      ...base.monsterFamilies,
      pack: {
        id: 'pack',
        name: 'Pack',
        colour: 0,
        description: '',
        ...(behaviours ? { behaviours } : {}),
      },
    },
    monsters: { ...base.monsters, wolf: { ...wolf, family: 'pack' } },
  };
}

function fightAt(
  state: GameState,
  tiles: {
    hero: { x: number; y: number };
    second: { x: number; y: number };
    wolf: { x: number; y: number };
  },
  wolfWounds = 0,
): GameState {
  const started = play(
    state,
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO, SECOND],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    {
      type: 'rollInitiative',
      faces: { fighter_1: 1, fighter_2: 1, fighter_3: 20 },
      at: 1,
      reason: '',
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: tiles.hero, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: tiles.second, free: true },
    { type: 'moveFighter', fighter: 'fighter_3', to: tiles.wolf, free: true },
  );
  const fight = started.fight;
  if (!fight) {
    throw new Error('no fight');
  }
  return {
    ...started,
    fight: {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === 'fighter_1'
          ? { ...each, wounds: 3 }
          : each.id === 'fighter_3'
            ? { ...each, wounds: wolfWounds }
            : each,
      ),
    },
  };
}

function plan(state: GameState) {
  const fight = state.fight;
  const map = state.maps.field;
  if (!fight || !map) {
    throw new Error('no fight');
  }
  return planTurn(state, fight, map);
}

describe('monster behaviours (answer 454 A)', () => {
  it('come from the family, or from the monster’s arms when the family picks none', () => {
    const chosen = fightAt(pack(['fleeHurt']), {
      hero: { x: 0, y: 0 },
      second: { x: 0, y: 4 },
      wolf: { x: 5, y: 2 },
    });
    const wolf = chosen.fight?.fighters.find((each) => each.id === 'fighter_3');
    if (!wolf) {
      throw new Error('no wolf');
    }
    expect(mindOf(chosen, wolf).focusWeak).toBe(false);
    const ranged = pack(undefined, { range: 5 });
    expect(armedBehaviours(ranged, wolf)).toEqual(['focusWeak', 'keepDistance']);
  });

  it('go for the wounded one when they focus on the weak', () => {
    const tiles = { hero: { x: 1, y: 1 }, second: { x: 3, y: 1 }, wolf: { x: 2, y: 2 } };
    expect(plan(fightAt(pack(['focusWeak']), tiles)).attack?.target).toEqual(tiles.hero);
  });

  it('shoot from as far as they can when they keep their distance', () => {
    const tiles = { hero: { x: 0, y: 2 }, second: { x: 0, y: 3 }, wolf: { x: 1, y: 2 } };
    const kept = plan(fightAt(pack(['keepDistance'], { range: 5 }), tiles));
    const stayed = plan(fightAt(pack([], { range: 5 }), tiles));
    expect(kept.attack).not.toBeNull();
    expect(kept.move?.x ?? 1).toBeGreaterThan(stayed.move?.x ?? 1);
  });

  it('pull a far foe in only when they push and pull', () => {
    const pull = { effect: 'pull' as const, range: 5, distance: 3 };
    const tiles = { hero: { x: 0, y: 0 }, second: { x: 0, y: 4 }, wolf: { x: 4, y: 0 } };
    expect(plan(fightAt(pack(['pushPull'], pull), tiles)).attack).not.toBeNull();
    expect(plan(fightAt(pack([], pull), tiles)).attack).toBeNull();
  });

  it('run away when badly hurt and they flee', () => {
    const tiles = { hero: { x: 0, y: 2 }, second: { x: 0, y: 3 }, wolf: { x: 1, y: 2 } };
    const fled = plan(fightAt(pack(['fleeHurt']), tiles, 3));
    expect(fled.attack).toBeNull();
    expect(fled.move?.x).toBeGreaterThan(1);
    expect(plan(fightAt(pack([]), tiles, 3)).attack).not.toBeNull();
  });
});
