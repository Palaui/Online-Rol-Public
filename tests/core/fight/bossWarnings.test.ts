import { describe, expect, it } from 'vitest';
import { damageShare, isFlying, type WarnedAttack } from '../../../src/core/fight/boss.ts';
import { type Fight, type Fighter, fighterHealth } from '../../../src/core/fight/fight.ts';
import { warnedTiles, withWarningPlaced } from '../../../src/core/fight/warnings.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import { withTurnStart } from '../../../src/core/state/fightWarnings.ts';
import type { GameState, Monster } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const ROWS = ['..........', '..........', '....#....#', '..........', '..........'];

function campaign(warned: WarnedAttack, flying = false): GameState {
  const state = { ...startedCampaign(), profile: 'master' as const };
  const arena = state.maps.map_riudarenes_arena as BattleMap;
  const map: BattleMap = {
    ...arena,
    id: 'map_test_warned',
    width: 10,
    height: 5,
    tiles: ROWS.join(''),
    foes: [],
    vendors: [],
    people: [],
    exits: [],
    secrets: [],
    props: [],
    decor: [],
    found: {},
    sprung: [],
  };
  const { floors: _, explored: __, ...plain } = map;
  const wolf = state.monsters[WOLF] as Monster;
  return {
    ...state,
    maps: { ...state.maps, [map.id]: plain },
    monsters: { ...state.monsters, [WOLF]: { ...wolf, boss: { warned, flying } } },
  };
}

function placed(state: GameState, spots: readonly Tile[], boss: Tile): GameState {
  const started = reduce(state, {
    type: 'startFight',
    map: 'map_test_warned',
    characters: Object.keys(state.characters),
    monsters: [{ template: WOLF, count: 1 }],
  });
  const fight = started.fight as Fight;
  const party = fight.fighters.filter((each) => each.side === 'party');
  const bossId = fight.fighters.find((each) => each.side === 'foes')?.id ?? '';
  return {
    ...started,
    fight: {
      ...fight,
      round: 2,
      order: [bossId, ...party.map((each) => each.id)],
      turn: 0,
      fighters: fight.fighters.map((each) =>
        each.side === 'foes'
          ? { ...each, tile: boss, facing: 'right' }
          : { ...each, tile: spots[party.indexOf(each)] ?? { x: 0, y: 0 } },
      ),
    },
  };
}

const FAR: readonly Tile[] = [
  { x: 0, y: 0 },
  { x: 0, y: 4 },
  { x: 1, y: 0 },
  { x: 1, y: 4 },
];

const bossOf = (state: GameState) =>
  (state.fight as Fight).fighters.find((each) => each.side === 'foes') as Fighter;
const partyAt = (state: GameState, index: number) =>
  (state.fight as Fight).fighters.filter((each) => each.side === 'party')[index] as Fighter;
const hurt = (before: GameState, after: GameState, index: number) =>
  fighterHealth(before, partyAt(before, index)).current -
  fighterHealth(after, partyAt(after, index)).current;

function warnedThenStruck(state: GameState): { warned: GameState; struck: GameState } {
  const fight = state.fight as Fight;
  const warned = { ...state, fight: withWarningPlaced(state, fight, bossOf(state).id) };
  return { warned, struck: withTurnStart(warned) };
}

describe('warned boss attacks (Mechanics 5.18)', () => {
  it('runs a warned lane into the first fighter in it', () => {
    const lane = campaign({ kind: 'lane', every: 1, damage: 6, reach: 8 });
    const state = placed(lane, [{ x: 6, y: 1 }, ...FAR.slice(1)], { x: 2, y: 1 });
    const { warned, struck } = warnedThenStruck(state);
    expect(warned.fight?.warnings?.[0]?.tiles).toHaveLength(7);
    expect(hurt(state, struck, 0)).toBeGreaterThan(0);
    expect(bossOf(struck).tile).toEqual({ x: 5, y: 1 });
    expect(bossOf(struck).acted).toBe(true);
    expect(struck.fight?.warnings).toEqual([]);
  });

  it('leaves the boss its move and attack after a warned strike in place (answer 760 A)', () => {
    const ring = campaign({ kind: 'ring', every: 1, damage: 4, reach: 1 });
    const state = placed(ring, [{ x: 3, y: 1 }, ...FAR.slice(1)], { x: 2, y: 1 });
    const { struck } = warnedThenStruck(state);
    expect(hurt(state, struck, 0)).toBeGreaterThan(0);
    expect(bossOf(struck).acted).toBe(false);
  });

  it('stuns a boss that runs into a wall, which then takes double harm', () => {
    const lane = campaign({ kind: 'lane', every: 1, damage: 6, reach: 8 });
    const state = placed(lane, [{ x: 7, y: 2 }, ...FAR.slice(1)], { x: 2, y: 2 });
    const { warned } = warnedThenStruck(state);
    expect(warned.fight?.warnings?.[0]?.tiles).toEqual([{ x: 3, y: 2 }]);
    const dodged = placed(lane, FAR, { x: 2, y: 2 });
    const struck = withTurnStart({
      ...dodged,
      fight: { ...(dodged.fight as Fight), warnings: warned.fight?.warnings ?? [] },
    });
    const boss = bossOf(struck);
    expect(boss.tile).toEqual({ x: 3, y: 2 });
    expect(boss.stunnedRound).toBe(3);
    expect(damageShare(struck, struck.fight as Fight, boss)).toBe(2);
  });

  it('keeps a steady lane on its feet when it runs into a wall, like the bucks (answer 714 A)', () => {
    const lane = campaign({ kind: 'lane', every: 1, damage: 6, reach: 8, steady: true });
    const state = placed(lane, [{ x: 7, y: 2 }, ...FAR.slice(1)], { x: 2, y: 2 });
    const { warned } = warnedThenStruck(state);
    const dodged = placed(lane, FAR, { x: 2, y: 2 });
    const struck = withTurnStart({
      ...dodged,
      fight: { ...(dodged.fight as Fight), warnings: warned.fight?.warnings ?? [] },
    });
    const boss = bossOf(struck);
    expect(boss.tile).toEqual({ x: 3, y: 2 });
    expect(boss.stunnedRound).not.toBe(3);
    expect(damageShare(struck, struck.fight as Fight, boss)).toBe(1);
  });

  it('takes double harm all the time while its form is exposed (answer 710 A)', () => {
    const ring = campaign({ kind: 'ring', every: 2, damage: 4, reach: 1 });
    const wolf = ring.monsters[WOLF] as Monster;
    const bare = placed(ring, FAR, { x: 3, y: 1 });
    expect(damageShare(bare, bare.fight as Fight, bossOf(bare))).toBe(1);
    const exposed = {
      ...bare,
      monsters: { ...bare.monsters, [WOLF]: { ...wolf, boss: { exposed: true } } },
    };
    expect(damageShare(exposed, exposed.fight as Fight, bossOf(exposed))).toBe(2);
  });

  it('strikes everyone around it with a warned ring, and not further', () => {
    const ring = campaign({ kind: 'ring', every: 2, damage: 4, reach: 1 });
    const state = placed(ring, [{ x: 4, y: 1 }, { x: 6, y: 1 }, ...FAR.slice(2)], { x: 3, y: 1 });
    const { struck } = warnedThenStruck(state);
    expect(hurt(state, struck, 0)).toBeGreaterThan(0);
    expect(hurt(state, struck, 1)).toBe(0);
    expect(bossOf(struck).cooldowns.warned).toBe(4);
  });

  it('rings a big boss from its whole body, not from its corner', () => {
    const ring = campaign({ kind: 'ring', every: 2, damage: 4, reach: 1 });
    const wolf = ring.monsters[WOLF] as Monster;
    const big = { ...ring, monsters: { ...ring.monsters, [WOLF]: { ...wolf, size: 2 } } };
    const state = placed(big, [{ x: 3, y: 2 }, { x: 4, y: 1 }, ...FAR.slice(2)], { x: 1, y: 0 });
    const { warned, struck } = warnedThenStruck(state);
    expect(warned.fight?.warnings?.[0]?.tiles).toHaveLength(8);
    expect(warned.fight?.warnings?.[0]?.tiles).not.toContainEqual({ x: 2, y: 1 });
    expect(hurt(state, struck, 0)).toBeGreaterThan(0);
    expect(hurt(state, struck, 1)).toBe(0);
  });

  it('strikes four straight lines from it with a warned cross, stopped by walls (answer 711 A)', () => {
    const cross = campaign({ kind: 'cross', every: 2, damage: 4, reach: 8 });
    const state = placed(cross, [{ x: 7, y: 1 }, { x: 6, y: 2 }, { x: 4, y: 4 }, FAR[3] as Tile], {
      x: 4,
      y: 1,
    });
    const { warned, struck } = warnedThenStruck(state);
    const tiles = warned.fight?.warnings?.[0]?.tiles ?? [];
    expect(tiles).toHaveLength(10);
    expect(tiles).not.toContainEqual({ x: 4, y: 2 });
    expect(hurt(state, struck, 0)).toBeGreaterThan(0);
    expect(hurt(state, struck, 1)).toBe(0);
    expect(hurt(state, struck, 2)).toBe(0);
  });

  it('floods all around it but the tiles beside it with a warned flood (answer 715 A)', () => {
    const flood = campaign({ kind: 'flood', every: 2, damage: 4, reach: 16 });
    const state = placed(flood, [{ x: 4, y: 0 }, { x: 9, y: 4 }, ...FAR.slice(2)], { x: 3, y: 1 });
    const { warned, struck } = warnedThenStruck(state);
    const tiles = warned.fight?.warnings?.[0]?.tiles ?? [];
    expect(tiles).toHaveLength(48 - 1 - 7);
    expect(tiles).not.toContainEqual({ x: 4, y: 0 });
    expect(hurt(state, struck, 0)).toBe(0);
    expect(hurt(state, struck, 1)).toBeGreaterThan(0);
  });

  it('pulls whoever its warned blow strikes toward it, never into it (answer 711 A)', () => {
    const whirl = campaign({ kind: 'ring', every: 2, damage: 2, reach: 5, pull: 2 });
    const state = placed(whirl, [{ x: 6, y: 1 }, { x: 3, y: 1 }, { x: 5, y: 4 }, FAR[3] as Tile], {
      x: 2,
      y: 1,
    });
    const { struck } = warnedThenStruck(state);
    expect(partyAt(struck, 0).tile).toEqual({ x: 4, y: 1 });
    expect(partyAt(struck, 1).tile).toEqual({ x: 3, y: 1 });
    expect(partyAt(struck, 2).tile).toEqual({ x: 3, y: 2 });
    expect(hurt(state, struck, 0)).toBeGreaterThan(0);
  });

  it('leaves burning ground where a warned blow fell, for two rounds (answer 715 A)', () => {
    const ring = campaign({ kind: 'ring', every: 2, damage: 4, reach: 1, leaves: 'fire' });
    const state = placed(ring, FAR, { x: 3, y: 1 });
    const { struck } = warnedThenStruck(state);
    const scorched = struck.maps.map_test_warned?.scorched ?? {};
    expect(Object.keys(scorched)).toHaveLength(7);
    expect(scorched['4,1']).toEqual({ kind: 'fire', until: 4 });
    expect(scorched['3,1']).toBeUndefined();
  });

  it('dives on the weakest, lands and can be struck in melee until the next round ends', () => {
    const dive = campaign({ kind: 'dive', every: 2, damage: 4, reach: 1 }, true);
    const state = placed(dive, [{ x: 7, y: 3 }, ...FAR.slice(1)], { x: 2, y: 1 });
    const weak = partyAt(state, 0);
    const wounded = {
      ...state,
      characters: {
        ...state.characters,
        [weak.source.kind === 'character' ? weak.source.id : '']: {
          ...(state.characters[
            weak.source.kind === 'character' ? weak.source.id : ''
          ] as GameState['characters'][string]),
          wounds: 3,
        },
      },
    };
    const fight = wounded.fight as Fight;
    expect(isFlying(wounded, fight, bossOf(wounded))).toBe(true);
    expect(damageShare(wounded, fight, bossOf(wounded), 1)).toBe(0);
    expect(damageShare(wounded, fight, bossOf(wounded), 5)).toBe(1);
    const { warned, struck } = warnedThenStruck(wounded);
    expect(warned.fight?.warnings?.[0]?.target).toEqual({ x: 7, y: 3 });
    expect(hurt(wounded, struck, 0)).toBeGreaterThan(0);
    const landed = bossOf(struck);
    expect(Math.max(Math.abs(landed.tile.x - 7), Math.abs(landed.tile.y - 3))).toBeLessThanOrEqual(
      1,
    );
    expect(isFlying(struck, struck.fight as Fight, landed)).toBe(false);
    expect(damageShare(struck, struck.fight as Fight, landed, 1)).toBe(1);
  });

  it('pushes straight away from the nearest tile of a big boss body', () => {
    const ring = campaign({ kind: 'ring', every: 2, damage: 2, reach: 2, push: 2 });
    const state = placed(ring, [{ x: 5, y: 2 }, ...FAR.slice(1)], { x: 2, y: 1 });
    const fight = state.fight as Fight;
    const big: GameState = {
      ...state,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.side === 'foes' ? { ...each, size: 2 } : each,
        ),
      },
    };
    const { struck } = warnedThenStruck(big);
    expect(partyAt(struck, 0).tile).toEqual({ x: 7, y: 2 });
  });

  it('tolls on everyone it sees, pushing them away, while a column shelters', () => {
    const toll = campaign({ kind: 'toll', every: 3, damage: 2, reach: 3, push: 2 });
    const state = placed(toll, [{ x: 5, y: 2 }, { x: 3, y: 3 }, ...FAR.slice(2)], { x: 2, y: 2 });
    const { struck } = warnedThenStruck(state);
    expect(hurt(state, struck, 0)).toBe(0);
    expect(hurt(state, struck, 1)).toBeGreaterThan(0);
    expect(partyAt(struck, 1).tile).toEqual({ x: 4, y: 4 });
  });
});

describe('warned blasts (Mechanics 5.18)', () => {
  it('marks a blast where most of the party stands, then the next one elsewhere', () => {
    const blast = campaign({ kind: 'blast', every: 2, damage: 4, reach: 1, count: 2 });
    const state = placed(
      blast,
      [
        { x: 7, y: 1 },
        { x: 8, y: 1 },
        { x: 0, y: 4 },
        { x: 4, y: 4 },
      ],
      { x: 2, y: 1 },
    );
    const { warned, struck } = warnedThenStruck(state);
    const tiles = warned.fight?.warnings?.[0]?.tiles ?? [];
    expect(tiles).toContainEqual({ x: 7, y: 1 });
    expect(tiles).toContainEqual({ x: 8, y: 1 });
    expect(tiles).toContainEqual({ x: 0, y: 4 });
    expect(tiles).not.toContainEqual({ x: 4, y: 4 });
    expect(hurt(state, struck, 0)).toBeGreaterThan(0);
    expect(hurt(state, struck, 2)).toBeGreaterThan(0);
    expect(hurt(state, struck, 3)).toBe(0);
  });
});

describe('warned blows on everyone (Mechanics 5.18)', () => {
  it('hurts the boss’s own side too, and its side keeps off the marked tiles', () => {
    const state = campaign({ kind: 'ring', every: 1, damage: 4, reach: 1, everyone: true });
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_test_warned',
      characters: Object.keys(state.characters),
      monsters: [{ template: WOLF, count: 2 }],
    });
    const fight = started.fight as Fight;
    const [boss, mate] = fight.fighters.filter((each) => each.side === 'foes') as [
      Fighter,
      Fighter,
    ];
    const party = fight.fighters.filter((each) => each.side === 'party');
    const set: GameState = {
      ...started,
      fight: {
        ...fight,
        round: 2,
        order: [boss.id, mate.id, ...party.map((each) => each.id)],
        turn: 0,
        fighters: fight.fighters.map((each) => {
          if (each.id === boss.id) {
            return { ...each, tile: { x: 3, y: 1 } };
          }
          if (each.id === mate.id) {
            return { ...each, tile: { x: 4, y: 1 } };
          }
          return { ...each, tile: FAR[party.indexOf(each)] ?? { x: 0, y: 0 } };
        }),
      },
    };
    const warned = { ...set, fight: withWarningPlaced(set, set.fight as Fight, boss.id) };
    expect(warnedTiles(warned.fight as Fight, 'foes').has('4,1')).toBe(true);
    const struck = withTurnStart(warned);
    const mateNow = (struck.fight as Fight).fighters.find((each) => each.id === mate.id) as Fighter;
    expect(fighterHealth(struck, mateNow).current).toBeLessThan(fighterHealth(set, mate).current);
  });
});

describe('warned attacks in turn (Mechanics 5.18)', () => {
  it('uses its warned attacks one after the other, each with its own wait', () => {
    const ring: WarnedAttack = { kind: 'ring', every: 1, damage: 4, reach: 1 };
    const toll: WarnedAttack = { kind: 'toll', every: 2, damage: 2, reach: 3, push: 1 };
    const state = placed(campaign(ring), [{ x: 4, y: 1 }, ...FAR.slice(1)], { x: 3, y: 1 });
    const rotating: GameState = {
      ...state,
      monsters: {
        ...state.monsters,
        [WOLF]: { ...(state.monsters[WOLF] as Monster), boss: { warned: [ring, toll] } },
      },
    };
    const first = warnedThenStruck(rotating);
    expect(first.warned.fight?.warnings?.[0]?.attack).toEqual(ring);
    expect(bossOf(first.struck).cooldowns.warned).toBe(3);
    const later: GameState = {
      ...first.struck,
      fight: { ...(first.struck.fight as Fight), round: 3 },
    };
    const second = warnedThenStruck(later);
    expect(second.warned.fight?.warnings?.[0]?.attack).toEqual(toll);
    expect(bossOf(second.struck).cooldowns.warned).toBe(5);
  });
});

describe('warned attacks in a whole fight (Mechanics 5.18)', () => {
  it('warns in the log at the end of the boss turn and strikes at its next', async () => {
    const { playFight } = await import('../../../src/core/fight/difficulty.ts');
    const { seededRandom } = await import('../../../src/core/random.ts');
    const state = campaign({ kind: 'ring', every: 1, damage: 3, reach: 1 });
    const played = playFight(
      state,
      {
        map: 'map_riudarenes_arena',
        characters: Object.keys(state.characters),
        monsters: [{ template: WOLF, count: 1 }],
      },
      seededRandom(3),
    );
    expect(played).not.toBeNull();
    expect(played?.state.log.some((entry) => entry.kind === 'warned_ring')).toBe(true);
  });

  it('warns with the boss’s own line when it has one', async () => {
    const { playFight } = await import('../../../src/core/fight/difficulty.ts');
    const { seededRandom } = await import('../../../src/core/random.ts');
    const says = 'El sostre cruix damunt vostre.';
    const state = campaign({ kind: 'ring', every: 1, damage: 3, reach: 1, says });
    const played = playFight(
      state,
      {
        map: 'map_riudarenes_arena',
        characters: Object.keys(state.characters),
        monsters: [{ template: WOLF, count: 1 }],
      },
      seededRandom(3),
    );
    const warned = played?.state.log.filter((entry) => entry.kind.startsWith('warned_')) ?? [];
    expect(warned.length).toBeGreaterThan(0);
    expect(
      warned.every((entry) => entry.kind === 'warned_says' && entry.params.says === says),
    ).toBe(true);
  });
});
