import { describe, expect, it } from 'vitest';
import { resolveSkill } from '../../../src/core/fight/attack.ts';
import { weaponryOf } from '../../../src/core/fight/attackChoices.ts';
import { planTurn } from '../../../src/core/fight/bot.ts';
import { fighterHealth } from '../../../src/core/fight/fight.ts';
import { PLAIN_SKILL, type Skill } from '../../../src/core/gems/gems.ts';
import { foundBy, withSecret } from '../../../src/core/map/secrets.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, skillGem } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const SWORD = { kind: 'weapon', weapon: 0, skill: null } as const;
const SKILL = { kind: 'weapon', weapon: 0, skill: 0 } as const;

function armed(gem: ReturnType<typeof skillGem>): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return {
    ...base,
    gems: { ...base.gems, [gem.id]: gem },
    characters: {
      ...base.characters,
      [HERO]: {
        ...hero,
        weapons: [{ kind: 'weapon', weapon: 'sword', gems: [{ kind: 'gem', gem: gem.id }] }],
      },
    },
  };
}

function skilled(effect: Skill['effect'], over: Partial<Skill> = {}): GameState {
  return armed(skillGem('odd', 'skill', { ...PLAIN_SKILL, effect, range: 4, ...over }));
}

function duel(state: GameState, wolf = { x: 3, y: 2 }, hero = { x: 1, y: 2 }): GameState {
  return play(
    state,
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    { type: 'moveFighter', fighter: 'fighter_1', to: hero, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: wolf, free: true },
  );
}

const attack = (
  state: GameState,
  choice: Extract<Action, { type: 'attack' }>['choice'],
  target: { x: number; y: number },
  face = 15,
) => play(state, { type: 'attack', fighter: 'fighter_1', choice, target, face, at: 2, reason: '' });

const fighter = (state: GameState, id: string) =>
  state.fight?.fighters.find((each) => each.id === id);

describe('odd gems (Claude’s ideas while Marc was flying)', () => {
  it('swap places with a mate in sight, never with a foe', () => {
    const state = skilled('swap', { affects: 'everyone' });
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const withMate = {
      ...state,
      characters: { ...state.characters, mate: { ...hero, id: 'mate', name: 'Mate' } },
    };
    const together = play(
      withMate,
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO, 'mate'],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      {
        type: 'rollInitiative',
        faces: { fighter_1: 20, fighter_2: 10, fighter_3: 1 },
        at: 1,
        reason: '',
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_3', to: { x: 1, y: 4 }, free: true },
    );
    const swapped = attack(together, SKILL, { x: 3, y: 2 });
    expect(fighter(swapped, 'fighter_1')?.tile).toEqual({ x: 3, y: 2 });
    expect(fighter(swapped, 'fighter_2')?.tile).toEqual({ x: 1, y: 2 });
    const refused = attack(together, SKILL, { x: 1, y: 4 });
    expect(fighter(refused, 'fighter_1')?.tile).toEqual({ x: 1, y: 2 });
    expect(fighter(refused, 'fighter_3')?.tile).toEqual({ x: 1, y: 4 });
  });

  it('mark a foe so every blow on it hurts one more', () => {
    const state = duel(skilled('mark'), { x: 2, y: 2 });
    const marked = attack(state, SKILL, { x: 2, y: 2 }, 19);
    expect(fighter(marked, 'fighter_2')?.marked).toBe(true);
    const plain = attack(state, SWORD, { x: 2, y: 2 }, 19);
    const wolfBefore = fighter(plain, 'fighter_2');
    const markedWolf = {
      ...marked,
      fight: marked.fight && {
        ...marked.fight,
        fighters: marked.fight.fighters.map((each) =>
          each.id === 'fighter_1' ? { ...each, acted: false } : each,
        ),
      },
    };
    const struck = attack(markedWolf, SWORD, { x: 2, y: 2 }, 19);
    const hurtPlain = wolfBefore
      ? fighterHealth(plain, wolfBefore).most - fighterHealth(plain, wolfBefore).current
      : 0;
    const wolfAfter = fighter(struck, 'fighter_2');
    const hurtMarked = wolfAfter
      ? fighterHealth(struck, wolfAfter).most - fighterHealth(struck, wolfAfter).current
      : 0;
    expect(hurtMarked).toBe(hurtPlain + 1);
  });

  it('light up hidden foes and secrets with a flare', () => {
    const base = skilled('flare', { area: 'blast', size: 1, range: 5 });
    const field = base.maps.field;
    if (!field) {
      throw new Error('no field');
    }
    const trapped = {
      ...base,
      maps: {
        ...base.maps,
        field: withSecret(field, { x: 4, y: 3 }, 'trap', { difficulty: 15, damage: 1, size: 1 }),
      },
    };
    const state = duel(trapped, { x: 4, y: 2 });
    const hiding = {
      ...state,
      fight: state.fight && {
        ...state.fight,
        fighters: state.fight.fighters.map((each) =>
          each.id === 'fighter_2' ? { ...each, hidden: 15 } : each,
        ),
      },
    };
    const lit = attack(hiding, SKILL, { x: 4, y: 2 });
    expect(fighter(lit, 'fighter_2')?.hidden).toBeUndefined();
    const map = lit.maps.field;
    const trap = map?.secrets[0];
    expect(trap).toBeDefined();
    expect(map && trap ? foundBy(map, trap.id, 'anyone') : false).toBe(true);
  });

  it('make a taunted foe go for whoever taunted it', () => {
    const taunted = attack(duel(skilled('taunt')), SKILL, { x: 3, y: 2 }, 19);
    expect(fighter(taunted, 'fighter_2')?.taunt).toBe('fighter_1');
    const wolfTurn = play(taunted, { type: 'endTurn', spots: {} });
    const fight = wolfTurn.fight;
    const map = wolfTurn.maps.field;
    if (!fight || !map) {
      throw new Error('no fight');
    }
    const plan = planTurn(wolfTurn, fight, map);
    expect(plan.attack?.target ?? plan.move).toBeTruthy();
    const calmed = play(wolfTurn, { type: 'endTurn', spots: {} });
    expect(fighter(calmed, 'fighter_2')?.taunt).toBeUndefined();
  });

  it('give back one health a round with a vampiric weapon', () => {
    const thirsty = armed({ ...skillGem('thirst', 'weaponPassive', PLAIN_SKILL), trait: 'drain' });
    const hero = thirsty.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const hurt = {
      ...thirsty,
      characters: { ...thirsty.characters, [HERO]: { ...hero, wounds: 3 } },
    };
    const struck = attack(duel(hurt, { x: 2, y: 2 }), SWORD, { x: 2, y: 2 }, 19);
    expect(struck.characters[HERO]?.wounds).toBe(2);
    const fight = struck.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const again = {
      ...struck,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === 'fighter_1' ? { ...each, acted: false } : each,
        ),
      },
    };
    const twice = attack(again, SWORD, { x: 2, y: 2 }, 19);
    expect(fighter(twice, 'fighter_2')?.wounds).toBeGreaterThan(
      fighter(struck, 'fighter_2')?.wounds ?? 0,
    );
    expect(twice.characters[HERO]?.wounds).toBe(2);
  });

  it('give back more health with a rarer vampiric weapon', () => {
    const purple = armed({
      ...skillGem('thirst', 'weaponPassive', PLAIN_SKILL),
      trait: 'drain',
      rarity: 3,
    });
    const hero = purple.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const hurt = {
      ...purple,
      characters: { ...purple.characters, [HERO]: { ...hero, wounds: 5 } },
    };
    const struck = attack(duel(hurt, { x: 2, y: 2 }), SWORD, { x: 2, y: 2 }, 19);
    expect(struck.characters[HERO]?.wounds).toBe(2);
  });

  it('hit two harder when badly hurt with last-stand courage', () => {
    const base = arena();
    const hero = base.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const brave = {
      ...base,
      gems: {
        ...base.gems,
        brave: { ...skillGem('brave', 'playerPassive', PLAIN_SKILL), trait: 'lastStand' as const },
      },
    };
    const wearing = (wounds: number): GameState => ({
      ...brave,
      characters: {
        ...brave.characters,
        [HERO]: { ...hero, wounds, passives: [{ kind: 'gem', gem: 'brave' }] },
      },
    });
    const dealt = (wounds: number) => {
      const state = duel(wearing(wounds), { x: 2, y: 2 });
      const fight = state.fight;
      const map = state.maps.field;
      const user = fight && fighter(state, 'fighter_1');
      const being = state.characters[HERO];
      const weaponry = being && weaponryOf(state, being, SWORD);
      if (!fight || !map || !user || !weaponry) {
        throw new Error('no duel');
      }
      return (
        resolveSkill(state, fight, map, user, { x: 2, y: 2 }, weaponry, 19)?.hits[0]?.damage ?? 0
      );
    };
    const fresh = duel(wearing(0), { x: 2, y: 2 });
    const self = fighter(fresh, 'fighter_1');
    const most = self ? fighterHealth(fresh, self).most : 0;
    expect(dealt(most - 1)).toBe(dealt(0) + 2);
  });

  it('let the bot light up a foe it knows is hidden there', () => {
    const state = duel(skilled('flare', { area: 'blast', size: 2, affects: 'foes' }), {
      x: 4,
      y: 2,
    });
    const fight = state.fight;
    const map = state.maps.field;
    if (!fight || !map) {
      throw new Error('no fight');
    }
    const hidden = {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === 'fighter_2' ? { ...each, hidden: 15 } : each,
      ),
    };
    const plan = planTurn({ ...state, fight: hidden }, hidden, map);
    expect(plan.attack?.choice).toEqual(SKILL);
  });

  it('let the bot swap a badly hurt mate out of a foe’s reach', () => {
    const state = skilled('swap', { affects: 'allies' });
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const withMate = {
      ...state,
      characters: {
        ...state.characters,
        mate: { ...hero, id: 'mate', name: 'Mate', wounds: 6 },
      },
    };
    const together = play(
      withMate,
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO, 'mate'],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      {
        type: 'rollInitiative',
        faces: { fighter_1: 20, fighter_2: 10, fighter_3: 1 },
        at: 1,
        reason: '',
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 1 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 4, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_3', to: { x: 5, y: 2 }, free: true },
    );
    const fight = together.fight;
    const map = together.maps.field;
    if (!fight || !map) {
      throw new Error('no fight');
    }
    const plan = planTurn(together, fight, map);
    expect(plan.attack).toEqual({ choice: SKILL, target: { x: 4, y: 2 } });
  });
});
