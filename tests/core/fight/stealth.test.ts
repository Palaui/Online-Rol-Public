import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import { type Facing, type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, skillGem, withClaw } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const STAB: AttackChoice = { kind: 'weapon', weapon: 0, skill: null };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

function duel(sneaky: boolean, wolfFacing: Facing): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  const shadow = { ...skillGem('shadow', 'weaponPassive', {}), trait: 'stealth' as const };
  const armed: GameState = {
    ...base,
    gems: { ...base.gems, shadow },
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
          {
            kind: 'weapon',
            weapon: 'sword',
            gems: sneaky ? [{ kind: 'gem', gem: 'shadow' }, null] : [null, null],
          },
          null,
        ],
      },
    },
  };
  const started = play(
    armed,
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 2, y: 2 }, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
  );
  const fight = fightOf(started);
  return {
    ...started,
    fight: {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === 'fighter_2' ? { ...each, facing: wolfFacing } : each,
      ),
    },
  };
}

function wound(state: GameState): number {
  const struck = play(state, {
    type: 'attack',
    fighter: 'fighter_1',
    choice: STAB,
    target: { x: 2, y: 2 },
    face: 20,
    at: 2,
    reason: '',
  });
  const wolf = (each: GameState) => fightOf(each).fighters.find((one) => one.id === 'fighter_2');
  const before = wolf(state);
  const after = wolf(struck);
  return before && after
    ? fighterHealth(state, before).current - fighterHealth(struck, after).current
    : 0;
}

describe('shadow blades (answer 525 A)', () => {
  it('strike 3 harder from behind, and as hard as any blade face to face', () => {
    expect(wound(duel(true, 'right')) - wound(duel(false, 'right'))).toBe(3);
    expect(wound(duel(true, 'left'))).toBe(wound(duel(false, 'left')));
  });

  it('strike harder at a foe that has not noticed anyone yet', () => {
    const resting = (state: GameState): GameState => {
      const fight = fightOf(state);
      return {
        ...state,
        fight: {
          ...fight,
          fighters: fight.fighters.map((each) =>
            each.id === 'fighter_2' ? { ...each, resting: true } : each,
          ),
        },
      };
    };
    expect(wound(resting(duel(true, 'left'))) - wound(duel(true, 'left'))).toBe(3);
  });
});

describe('hunting axes (answer 523 A)', () => {
  it('turn a mark into prey: every blow of the party then hurts it 3 more instead of 1', () => {
    const plain = duel(false, 'left');
    const fight = fightOf(plain);
    const as = (marked: { readonly marked?: boolean; readonly prey?: boolean }): GameState => ({
      ...plain,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === 'fighter_2' ? { ...each, ...marked } : each,
        ),
      },
    });
    expect(wound(as({ marked: true })) - wound(plain)).toBe(1);
    expect(wound(as({ marked: true, prey: true })) - wound(plain)).toBe(3);
  });

  it('make prey of what they mark, while a plain mark only marks', () => {
    const marking = (hunting: boolean): GameState => {
      const state = duel(false, 'left');
      const hero = state.characters[HERO];
      if (!hero) {
        throw new Error('no hero');
      }
      const instinct = { ...skillGem('instinct', 'weaponPassive', {}), trait: 'hunt' as const };
      const point = skillGem('point', 'skill', { effect: 'mark', range: 4 });
      return {
        ...state,
        gems: { ...state.gems, instinct, point },
        characters: {
          [HERO]: {
            ...hero,
            weapons: [
              {
                kind: 'weapon',
                weapon: 'sword',
                gems: [
                  hunting ? { kind: 'gem', gem: 'instinct' } : null,
                  { kind: 'gem', gem: 'point' },
                ],
              },
              null,
            ],
          },
        },
      };
    };
    const mark: Action = {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'weapon', weapon: 0, skill: 1 },
      target: { x: 2, y: 2 },
      face: 20,
      at: 2,
      reason: '',
    };
    const wolf = (state: GameState) =>
      fightOf(state).fighters.find((each) => each.id === 'fighter_2');
    expect(wolf(play(marking(true), mark))).toMatchObject({ marked: true, prey: true });
    expect(wolf(play(marking(false), mark))?.prey).toBeUndefined();
  });
});

describe('duel swords (answer 523 A)', () => {
  const clawed = (riposting: boolean, face: number): { before: GameState; after: GameState } => {
    const state = withClaw(duel(false, 'left'), { effect: 'damage' });
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const parry = { ...skillGem('parry', 'weaponPassive', {}), trait: 'riposte' as const };
    const armed: GameState = {
      ...state,
      gems: { ...state.gems, parry },
      characters: {
        [HERO]: {
          ...hero,
          weapons: [
            {
              kind: 'weapon',
              weapon: 'sword',
              gems: [riposting ? { kind: 'gem', gem: 'parry' } : null, null],
            },
            null,
          ],
        },
      },
    };
    const fight = fightOf(armed);
    const before = { ...armed, fight: { ...fight, turn: fight.order.indexOf('fighter_2') } };
    const after = play(before, {
      type: 'attack',
      fighter: 'fighter_2',
      choice: { kind: 'monster', skill: 0 },
      target: { x: 1, y: 2 },
      face,
      at: 3,
      reason: '',
    });
    return { before, after };
  };
  const wolfHealth = (state: GameState) => {
    const wolf = fightOf(state).fighters.find((each) => each.id === 'fighter_2');
    return wolf ? fighterHealth(state, wolf).current : 0;
  };

  it('strike back a foe that misses them up close', () => {
    const missed = clawed(true, 1);
    expect(wolfHealth(missed.after)).toBeLessThan(wolfHealth(missed.before));
  });

  it('do nothing when the blow lands, or with a plain blade', () => {
    const struck = clawed(true, 20);
    expect(wolfHealth(struck.after)).toBe(wolfHealth(struck.before));
    const plain = clawed(false, 1);
    expect(wolfHealth(plain.after)).toBe(wolfHealth(plain.before));
  });
});

describe('stunning maces (answer 527 B)', () => {
  it('leave a struck foe unable to move on its next turn', () => {
    const state = duel(false, 'left');
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const thud = { ...skillGem('thud', 'weaponPassive', {}), trait: 'daze' as const };
    const armed: GameState = {
      ...state,
      gems: { ...state.gems, thud },
      characters: {
        [HERO]: {
          ...hero,
          weapons: [
            { kind: 'weapon', weapon: 'sword', gems: [{ kind: 'gem', gem: 'thud' }, null] },
            null,
          ],
        },
      },
    };
    const struck = play(armed, {
      type: 'attack',
      fighter: 'fighter_1',
      choice: STAB,
      target: { x: 2, y: 2 },
      face: 20,
      at: 2,
      reason: '',
    });
    const fight = fightOf(struck);
    const onWolf = { ...struck, fight: { ...fight, turn: fight.order.indexOf('fighter_2') } };
    const step: Action = {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 3, y: 2 },
      free: false,
    };
    expect(play(onWolf, step)).toBe(onWolf);
    const plain = {
      ...armed,
      fight: { ...fightOf(armed), turn: fightOf(armed).order.indexOf('fighter_2') },
    };
    expect(play(plain, step)).not.toBe(plain);
  });
});

describe('siege crossbows (answer 532 A)', () => {
  const crossbow = (traits: readonly ('reload' | 'steady')[]): GameState => {
    const state = duel(false, 'left');
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const gems = Object.fromEntries(
      traits.map((trait) => [trait, { ...skillGem(trait, 'weaponPassive', {}), trait }]),
    );
    return {
      ...state,
      gems: { ...state.gems, ...gems },
      characters: {
        [HERO]: {
          ...hero,
          weapons: [
            {
              kind: 'weapon',
              weapon: 'sword',
              gems: [0, 1].map((slot) => {
                const trait = traits[slot];
                return trait ? { kind: 'gem' as const, gem: trait } : null;
              }),
            },
            null,
          ],
        },
      },
    };
  };
  const shoot: Action = {
    type: 'attack',
    fighter: 'fighter_1',
    choice: STAB,
    target: { x: 2, y: 2 },
    face: 20,
    at: 2,
    reason: '',
  };
  const nextRound = (state: GameState, rounds: number): GameState => {
    const fight = fightOf(state);
    return {
      ...state,
      fight: {
        ...fight,
        round: fight.round + rounds,
        turn: fight.order.indexOf('fighter_1'),
        fighters: fight.fighters.map((each) => ({ ...each, acted: false, moved: 0 })),
      },
    };
  };

  it('spend the turn after a shot reloading', () => {
    const shot = play(crossbow(['reload']), shoot);
    const reloading = nextRound(shot, 1);
    const loaded = nextRound(shot, 2);
    expect(play(reloading, shoot)).toBe(reloading);
    expect(play(loaded, shoot)).not.toBe(loaded);
  });

  it('hit 3 harder when the shooter has not moved this turn', () => {
    const still = crossbow(['steady']);
    const fight = fightOf(still);
    const walked = {
      ...still,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === 'fighter_1' ? { ...each, moved: 1 } : each,
        ),
      },
    };
    expect(wound(still) - wound(walked)).toBe(3);
  });
});

describe('chains (answer 530 A)', () => {
  it('drag a foe to the wielder, whose next blow at it does 2 more', () => {
    const state = duel(false, 'left');
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const drag = skillGem('drag', 'skill', { effect: 'pull', range: 4, distance: 3 });
    const hold = { ...skillGem('hold', 'weaponPassive', {}), trait: 'hook' as const };
    const armed: GameState = {
      ...state,
      gems: { ...state.gems, drag, hold },
      characters: {
        [HERO]: {
          ...hero,
          weapons: [
            {
              kind: 'weapon',
              weapon: 'sword',
              gems: [
                { kind: 'gem', gem: 'drag' },
                { kind: 'gem', gem: 'hold' },
              ],
            },
            null,
          ],
        },
      },
    };
    const far = play(armed, {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 4, y: 2 },
      free: true,
    });
    const dragged = play(far, {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'weapon', weapon: 0, skill: 0 },
      target: { x: 4, y: 2 },
      face: 20,
      at: 2,
      reason: '',
    });
    const wolf = fightOf(dragged).fighters.find((each) => each.id === 'fighter_2');
    expect(wolf?.tile).toEqual({ x: 2, y: 2 });
    expect(wolf?.hookedBy).toBe('fighter_1');
    const ready = {
      ...dragged,
      fight: {
        ...fightOf(dragged),
        fighters: fightOf(dragged).fighters.map((each) =>
          each.id === 'fighter_1' ? { ...each, acted: false } : each,
        ),
      },
    };
    const unhooked = {
      ...ready,
      fight: {
        ...fightOf(ready),
        fighters: fightOf(ready).fighters.map((each) => {
          const { hookedBy: _, ...free } = each;
          return free;
        }),
      },
    };
    expect(wound(ready) - wound(unhooked)).toBe(2);
    const after = play(ready, {
      type: 'attack',
      fighter: 'fighter_1',
      choice: STAB,
      target: { x: 2, y: 2 },
      face: 20,
      at: 3,
      reason: '',
    });
    expect(
      fightOf(after).fighters.find((each) => each.id === 'fighter_2')?.hookedBy,
    ).toBeUndefined();
  });
});
