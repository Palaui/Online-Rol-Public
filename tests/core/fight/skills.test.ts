import { describe, expect, it } from 'vitest';
import {
  type AttackChoice,
  attackChoicesOf,
  BARE_HANDS,
} from '../../../src/core/fight/attackChoices.ts';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, withClaw, withSkill } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const SKILL: AttackChoice = { kind: 'weapon', weapon: 0, skill: 1 };
const CLAW: AttackChoice = { kind: 'monster', skill: 0 };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

function fighting(
  state: GameState,
  wolves: number,
  tiles: Record<string, { x: number; y: number }>,
  faces: Record<string, number>,
): GameState {
  const started = play(state, {
    type: 'startFight',
    map: 'field',
    characters: [HERO],
    monsters: [{ template: 'wolf', count: wolves }],
  });
  const moved = Object.entries(tiles).reduce(
    (current, [fighter, to]) => reduce(current, { type: 'moveFighter', fighter, to, free: true }),
    started,
  );
  return play(moved, { type: 'rollInitiative', faces, at: 1, reason: '' });
}

function use(fighter: string, choice: AttackChoice, target: { x: number; y: number }, face = 20) {
  return { type: 'attack', fighter, choice, target, face, at: 2, reason: 'Habilitat' } as const;
}

function fighter(state: GameState, id: string) {
  const found = fightOf(state).fighters.find((each) => each.id === id);
  if (!found) {
    throw new Error(`no ${id}`);
  }
  return found;
}

describe('healing skills (Mechanics 5.8)', () => {
  it('heal the weapon attack plus the skill without a roll, then wait their cooldown', () => {
    const start = withSkill({ effect: 'heal', affects: 'allies', cooldown: 2 }, { damage: 1 });
    const hurt = {
      ...start,
      characters: {
        ...start.characters,
        [HERO]: { ...(start.characters[HERO] as GameState['characters'][string]), wounds: 6 },
      },
    };
    let state = fighting(hurt, 1, { fighter_2: { x: 5, y: 4 } }, { fighter_1: 20, fighter_2: 1 });
    state = play(state, use('fighter_1', SKILL, { x: 0, y: 0 }));
    expect(state.characters[HERO]?.wounds).toBe(2);
    expect(state.rolls).toHaveLength(2);
    expect(fighter(state, 'fighter_1').cooldowns).toEqual({ w0s1: 4 });
    const nextRound = play(
      state,
      { type: 'endTurn' },
      { type: 'endTurn' },
      { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 3, reason: '' },
    );
    expect(play(nextRound, use('fighter_1', SKILL, { x: 0, y: 0 }))).toBe(nextRound);
  });

  it('bring a fallen ally back with that much health', () => {
    const state = fighting(
      withClaw(arena(), { effect: 'revive', affects: 'allies', range: 3 }, { damage: 2 }),
      2,
      { fighter_1: { x: 0, y: 4 }, fighter_2: { x: 3, y: 0 }, fighter_3: { x: 5, y: 0 } },
      { fighter_1: 1, fighter_2: 2, fighter_3: 20 },
    );
    const fallen: GameState = {
      ...state,
      fight: {
        ...fightOf(state),
        fighters: fightOf(state).fighters.map((each) =>
          each.id === 'fighter_2' ? { ...each, wounds: 4 } : each,
        ),
        defeated: ['wolf'],
      },
    };
    const revived = play(fallen, use('fighter_3', CLAW, { x: 3, y: 0 }));
    expect(fighterHealth(revived, fighter(revived, 'fighter_2')).current).toBe(2);
    expect(fightOf(revived).defeated).toEqual([]);
  });
});

describe('moving skills (Mechanics 5.8)', () => {
  it('dash adds movement for the turn', () => {
    let state = fighting(
      withSkill({ effect: 'dash', distance: 3 }),
      1,
      { fighter_2: { x: 5, y: 4 } },
      { fighter_1: 20, fighter_2: 1 },
    );
    state = play(state, use('fighter_1', SKILL, { x: 0, y: 0 }));
    state = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 5, y: 0 },
      free: false,
    });
    expect(fighter(state, 'fighter_1').tile).toEqual({ x: 5, y: 0 });
  });

  it('jump lands on a free tile within its distance, never on a fighter', () => {
    const state = fighting(
      withSkill({ effect: 'jump', distance: 3 }),
      1,
      { fighter_2: { x: 3, y: 0 } },
      { fighter_1: 20, fighter_2: 1 },
    );
    expect(play(state, use('fighter_1', SKILL, { x: 3, y: 0 }))).toBe(state);
    expect(play(state, use('fighter_1', SKILL, { x: 4, y: 0 }))).toBe(state);
    const jumped = play(state, use('fighter_1', SKILL, { x: 2, y: 2 }));
    expect(fighter(jumped, 'fighter_1').tile).toEqual({ x: 2, y: 2 });
    expect(jumped.rolls).toHaveLength(2);
  });
});

function longSword(state: GameState) {
  const sword = state.weapons.sword;
  if (!sword) {
    throw new Error('no sword');
  }
  return { ...sword, range: 4 };
}

describe('pushing skills (Mechanics 5.8)', () => {
  it('push a hit target away and pull it closer, until something stops it', () => {
    const pushing = fighting(
      withSkill({ effect: 'push', distance: 2 }),
      2,
      { fighter_2: { x: 1, y: 0 }, fighter_3: { x: 4, y: 0 } },
      { fighter_1: 20, fighter_2: 1, fighter_3: 1 },
    );
    const pushed = play(pushing, use('fighter_1', SKILL, { x: 1, y: 0 }));
    expect(fighter(pushed, 'fighter_2').tile).toEqual({ x: 3, y: 0 });
    expect(fighter(pushed, 'fighter_2').wounds).toBe(0);
    const missed = play(pushing, use('fighter_1', SKILL, { x: 1, y: 0 }, 1));
    expect(fighter(missed, 'fighter_2').tile).toEqual({ x: 1, y: 0 });
    const long = withSkill({ effect: 'pull', distance: 5 });
    const pulling = fighting(
      {
        ...long,
        weapons: { ...long.weapons, sword: longSword(long) },
      },
      1,
      { fighter_2: { x: 4, y: 0 } },
      { fighter_1: 20, fighter_2: 1 },
    );
    const pulled = play(pulling, use('fighter_1', SKILL, { x: 4, y: 0 }));
    expect(fighter(pulled, 'fighter_2').tile).toEqual({ x: 1, y: 0 });
  });
});

describe('pushing skills that hurt (answer 762 A)', () => {
  it('hurt by their damage bonus as well as moving the target', () => {
    const long = withSkill({ effect: 'pull', distance: 5 }, { damage: 3 });
    const pulling = fighting(
      { ...long, weapons: { ...long.weapons, sword: longSword(long) } },
      1,
      { fighter_2: { x: 4, y: 0 } },
      { fighter_1: 20, fighter_2: 1 },
    );
    const pulled = play(pulling, use('fighter_1', SKILL, { x: 4, y: 0 }));
    expect(fighter(pulled, 'fighter_2').tile).toEqual({ x: 1, y: 0 });
    expect(fighter(pulled, 'fighter_2').wounds).toBeGreaterThan(0);
  });
});

describe('skill areas and targets (Mechanics 5.8)', () => {
  it('reach as far as their size', () => {
    const state = fighting(
      withSkill({ area: 'around', size: 2 }),
      2,
      { fighter_1: { x: 2, y: 2 }, fighter_2: { x: 4, y: 4 }, fighter_3: { x: 5, y: 2 } },
      { fighter_1: 20, fighter_2: 1, fighter_3: 1 },
    );
    const hit = play(state, use('fighter_1', SKILL, { x: 2, y: 2 }));
    expect(fighter(hit, 'fighter_2').wounds).toBeGreaterThan(0);
    expect(fighter(hit, 'fighter_3').wounds).toBe(0);
  });

  it('hurt allies too when they affect everyone, but never the user', () => {
    const state = fighting(
      withClaw(arena(), { area: 'blast', affects: 'everyone', range: 3 }, { damage: 2 }),
      2,
      { fighter_1: { x: 0, y: 2 }, fighter_2: { x: 1, y: 2 }, fighter_3: { x: 3, y: 2 } },
      { fighter_1: 1, fighter_2: 1, fighter_3: 20 },
    );
    const blasted = play(state, use('fighter_3', CLAW, { x: 0, y: 2 }));
    expect(blasted.characters[HERO]?.wounds).toBeGreaterThan(0);
    expect(fighter(blasted, 'fighter_2').wounds).toBeGreaterThan(0);
    expect(fighter(blasted, 'fighter_3').wounds).toBe(0);
  });
});

describe('monster skills (Mechanics 5.8)', () => {
  it('hit with their own attack, and a monster without a basic skill can attack bare-handed', () => {
    const clawed = withClaw(arena(), {}, { damage: 2 });
    const wolf = clawed.monsters.wolf;
    expect(wolf && attackChoicesOf(clawed, wolf)).toEqual([CLAW]);
    const slow = withClaw(arena(), { cooldown: 1 }, { damage: 2 });
    const slowWolf = slow.monsters.wolf;
    expect(slowWolf && attackChoicesOf(slow, slowWolf)).toEqual([BARE_HANDS, CLAW]);
    const state = fighting(
      clawed,
      1,
      { fighter_1: { x: 0, y: 0 }, fighter_2: { x: 1, y: 0 } },
      { fighter_1: 1, fighter_2: 20 },
    );
    const struck = play(state, use('fighter_2', CLAW, { x: 0, y: 0 }));
    expect(struck.characters[HERO]?.wounds).toBe(2);
  });
});
