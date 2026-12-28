import { describe, expect, it } from 'vitest';
import { referenceParty } from '../../../src/content/referenceParty.ts';
import { planTurn } from '../../../src/core/fight/bot.ts';
import { currentFighter, type Fight, type Fighter } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import { distance } from '../../../src/core/map/pathing.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const PARTY = ['character_nil', 'character_lluc', 'character_greta', 'character_berta'];
const MAP = 'map_old_bridge';

function fighterOf(fight: Fight, character: string): Fighter {
  const found = fight.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === character,
  );
  if (!found) {
    throw new Error(`no fighter for ${character}`);
  }
  return found;
}

function onTheBridge(
  first: string,
  placed: Record<string, Tile>,
  foes: readonly Tile[],
): GameState {
  const started = reduce(
    { ...startedCampaign(), profile: 'master' },
    { type: 'startFight', map: MAP, characters: PARTY, monsters: [] },
  );
  const fight = started.fight as Fight;
  const moves = [
    ...Object.entries(placed).map(([character, to]) => ({
      id: fighterOf(fight, character).id,
      to,
    })),
    ...fight.fighters
      .filter((each) => each.side === 'foes')
      .map((each, index) => ({ id: each.id, to: foes[index] ?? { x: 23, y: 2 + index } })),
  ];
  const moved = moves.reduce(
    (state, { id, to }) => reduce(state, { type: 'moveFighter', fighter: id, to, free: true }),
    started,
  );
  const faces = Object.fromEntries(
    (moved.fight as Fight).fighters.map((each) => [
      each.id,
      each.id === fighterOf(fight, first).id ? 20 : 1,
    ]),
  );
  return reduce(moved, { type: 'rollInitiative', faces, at: 0, reason: '' });
}

describe('the party bot gives the front to a sturdier mate (answer 728 A)', () => {
  it('on the Pont Vell, a frailer fighter at the front steps back past the sturdy one behind', () => {
    const state = onTheBridge(
      'character_berta',
      {
        character_berta: { x: 13, y: 6 },
        character_greta: { x: 12, y: 6 },
        character_nil: { x: 8, y: 5 },
        character_lluc: { x: 8, y: 9 },
      },
      [{ x: 14, y: 6 }],
    );
    const fight = state.fight as Fight;
    const berta = currentFighter(fight) as Fighter;
    expect(berta.id).toBe(fighterOf(fight, 'character_berta').id);
    const plan = planTurn(state, fight, state.maps[MAP] as BattleMap);
    const wolf = { x: 14, y: 6 };
    expect(plan.move).not.toBeNull();
    expect(distance(plan.move as Tile, wolf)).toBeGreaterThan(distance({ x: 12, y: 6 }, wolf));
  });

  it('keeps fighting at the front when nobody sturdier stands behind', () => {
    const state = onTheBridge(
      'character_greta',
      {
        character_greta: { x: 13, y: 6 },
        character_berta: { x: 12, y: 6 },
        character_nil: { x: 8, y: 5 },
        character_lluc: { x: 8, y: 9 },
      },
      [{ x: 14, y: 6 }],
    );
    const fight = state.fight as Fight;
    const plan = planTurn(state, fight, state.maps[MAP] as BattleMap);
    expect(plan.attack).not.toBeNull();
    expect(plan.move).toBeNull();
  });
});

describe('the party bot lets the sturdiest lead (answer 729 A, gross mistake 1)', () => {
  it('a frail fighter walking to the foes does not get ahead of a sturdier mate', () => {
    const state = onTheBridge(
      'character_lluc',
      {
        character_lluc: { x: 5, y: 6 },
        character_greta: { x: 4, y: 7 },
        character_nil: { x: 3, y: 5 },
        character_berta: { x: 3, y: 9 },
      },
      [{ x: 18, y: 6 }],
    );
    const fight = state.fight as Fight;
    const plan = planTurn(state, fight, state.maps[MAP] as BattleMap);
    const wolf = { x: 18, y: 6 };
    const end = plan.move ?? { x: 5, y: 6 };
    expect(plan.attack).toBeNull();
    expect(distance(end, wolf)).toBeGreaterThanOrEqual(distance({ x: 4, y: 7 }, wolf));
  });
});

describe('the party bot holds the end of a narrow pass (answer 729 A, gross mistake 3)', () => {
  it('waits off the Pont Vell for the wolves instead of walking onto it', () => {
    const state = onTheBridge(
      'character_greta',
      {
        character_greta: { x: 7, y: 6 },
        character_nil: { x: 6, y: 5 },
        character_lluc: { x: 5, y: 7 },
        character_berta: { x: 6, y: 7 },
      },
      [{ x: 15, y: 6 }],
    );
    const plan = planTurn(state, state.fight as Fight, state.maps[MAP] as BattleMap);
    expect(plan.attack).toBeNull();
    expect((plan.move ?? { x: 7, y: 6 }).x).toBeLessThanOrEqual(8);
  });

  it('still crosses when the foes would not come', () => {
    const state = onTheBridge(
      'character_greta',
      {
        character_greta: { x: 7, y: 6 },
        character_nil: { x: 6, y: 5 },
        character_lluc: { x: 5, y: 7 },
        character_berta: { x: 6, y: 7 },
      },
      [{ x: 15, y: 6 }],
    );
    const late = { ...state, fight: { ...(state.fight as Fight), round: 9 } };
    const plan = planTurn(late, late.fight, late.maps[MAP] as BattleMap);
    expect((plan.move ?? { x: 7, y: 6 }).x).toBeGreaterThan(8);
  });
});

describe('the party bot strikes the foe that calls for help (answer 729 A, gross mistake 6)', () => {
  it('shoots the Llop alfa rather than a cub when it reaches both', () => {
    const state = onTheBridge(
      'character_lluc',
      {
        character_lluc: { x: 12, y: 6 },
        character_greta: { x: 6, y: 6 },
        character_nil: { x: 5, y: 7 },
        character_berta: { x: 6, y: 7 },
      },
      [
        { x: 15, y: 7 },
        { x: 22, y: 2 },
        { x: 15, y: 5 },
        { x: 22, y: 4 },
      ],
    );
    const fight = state.fight as Fight;
    const alpha = fight.fighters.find(
      (each) => each.source.kind === 'monster' && each.source.template === 'monster_alpha_wolf',
    );
    const plan = planTurn(state, fight, state.maps[MAP] as BattleMap);
    expect(plan.attack?.target).toEqual(alpha?.tile);
  });
});

function healerTurn(wounds: Record<string, number>, spots: Record<string, Tile>): GameState {
  const healer = 'character_greta';
  const base = referenceParty();
  const wounded = {
    ...base,
    characters: Object.fromEntries(
      Object.entries(base.characters).map(([id, each]) => [
        id,
        { ...each, wounds: wounds[id] ?? 0 },
      ]),
    ),
  };
  const started = reduce(wounded, {
    type: 'startFight',
    map: MAP,
    characters: PARTY,
    monsters: [],
  });
  const fight = started.fight as Fight;
  const moves = [
    ...Object.entries(spots).map(([id, to]) => ({ id: fighterOf(fight, id).id, to })),
    ...fight.fighters
      .filter((each) => each.side === 'foes')
      .map((each, index) => ({ id: each.id, to: { x: 23, y: 2 + index } })),
  ];
  const moved = moves.reduce(
    (state, { id, to }) => reduce(state, { type: 'moveFighter', fighter: id, to, free: true }),
    started,
  );
  const faces = Object.fromEntries(
    (moved.fight as Fight).fighters.map((each) => [
      each.id,
      each.id === fighterOf(fight, healer).id ? 20 : 1,
    ]),
  );
  return reduce(moved, { type: 'rollInitiative', faces, at: 0, reason: '' });
}

describe('the healer bot (videogame playtest: Lluc healed only himself; answer 729 A, gross mistake 5)', () => {
  it('heals a mate who misses as much life as the healer', () => {
    const spots: Record<string, Tile> = {
      character_greta: { x: 5, y: 6 },
      character_nil: { x: 5, y: 7 },
      character_lluc: { x: 3, y: 9 },
      character_berta: { x: 3, y: 3 },
    };
    const ready = healerTurn({ character_greta: 4, character_nil: 4 }, spots);
    const plan = planTurn(ready, ready.fight as Fight, ready.maps[MAP] as BattleMap);
    expect(plan.attack?.target).toEqual(spots.character_nil);
  });

  it('heals the mate most in need when two miss as much', () => {
    const spots: Record<string, Tile> = {
      character_greta: { x: 5, y: 6 },
      character_berta: { x: 5, y: 5 },
      character_lluc: { x: 5, y: 7 },
      character_nil: { x: 3, y: 9 },
    };
    const ready = healerTurn({ character_berta: 4, character_lluc: 4 }, spots);
    const plan = planTurn(ready, ready.fight as Fight, ready.maps[MAP] as BattleMap);
    expect(plan.attack?.target).toEqual(spots.character_lluc);
  });
});
