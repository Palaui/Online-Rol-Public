import { describe, expect, it } from 'vitest';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import {
  EVERYONE,
  foundBy,
  mapSeenBy,
  spotDifficulty,
  spotted,
} from '../../../src/core/map/secrets.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const VAULT = mapFromText('vault', {
  name: 'Volta',
  rows: ['...#..', '...#..', '...#..', '...#..', '...#..'],
});

const withVault = (): GameState => {
  const base = arena();
  return play(
    { ...base, maps: { ...base.maps, vault: VAULT } },
    {
      type: 'placeSecret',
      map: 'vault',
      tile: { x: 3, y: 2 },
      kind: 'door',
      difficulty: 10,
      damage: 0,
      size: 0,
    },
  );
};

describe('secret doors (Mechanics 6.6)', () => {
  it('only sit in walls, and look like a wall to whoever has not found them', () => {
    const state = withVault();
    const map = state.maps.vault ?? VAULT;
    expect(map.secrets.map((each) => each.tile)).toEqual([{ x: 3, y: 2 }]);
    expect(
      play(state, {
        type: 'placeSecret',
        map: 'vault',
        tile: { x: 0, y: 0 },
        kind: 'door',
        difficulty: 10,
        damage: 0,
        size: 0,
      }).maps.vault?.secrets,
    ).toHaveLength(1);
    expect(mapSeenBy(map, HERO).tiles).toBe(map.tiles);
    expect(mapSeenBy(map, EVERYONE).tiles[2 * 6 + 3]).toBe('+');
  });

  it('are spotted with a secret d20 plus perception, harder from afar and only in sight', () => {
    const map = withVault().maps.vault ?? VAULT;
    const secret = map.secrets[0] ?? fail();
    expect(spotDifficulty(secret, { x: 2, y: 2 })).toBe(10);
    expect(spotDifficulty(secret, { x: 0, y: 2 })).toBe(11);
    expect(spotted(map, HERO, { x: 0, y: 2 }, 2, { [secret.id]: 9 })).toEqual([secret.id]);
    expect(spotted(map, HERO, { x: 0, y: 2 }, 2, { [secret.id]: 8 })).toEqual([]);
    expect(spotted(map, HERO, { x: 5, y: 1 }, 20, { [secret.id]: 20 })).toEqual([secret.id]);
    expect(spotted(map, HERO, { x: 3, y: 4 }, 20, { [secret.id]: 20 })).toEqual([]);
  });

  it('are found at the end of a turn and open for the whole party at once (answer after the videogame playtest)', () => {
    let state = play(
      withVault(),
      { type: 'startFight', map: 'vault', characters: [HERO], monsters: [], exploring: true },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
      { type: 'rollInitiative', faces: { fighter_1: 10 }, at: 1, reason: '' },
    );
    const secret = state.maps.vault?.secrets[0]?.id ?? fail();
    expect(
      play(state, { type: 'moveFighter', fighter: 'fighter_1', to: { x: 4, y: 2 }, free: false })
        .fight?.fighters[0]?.tile,
    ).toEqual({ x: 2, y: 2 });
    state = play(state, { type: 'endTurn', spots: { [secret]: 20 } });
    expect(state.maps.vault && foundBy(state.maps.vault, secret, HERO)).toBe(true);
    expect(state.maps.vault && foundBy(state.maps.vault, secret, 'someone')).toBe(true);
    state = play(
      state,
      { type: 'rollInitiative', faces: { fighter_1: 10 }, at: 2, reason: '' },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 4, y: 2 }, free: false },
    );
    expect(state.fight?.fighters[0]?.tile).toEqual({ x: 4, y: 2 });
    expect(state.maps.vault && foundBy(state.maps.vault, secret, 'someone')).toBe(true);
  });

  it('can be shown to everyone by the master, travel in the map text, and older saves have none', () => {
    const state = withVault();
    const secret = state.maps.vault?.secrets[0]?.id ?? fail();
    expect(play(state, { type: 'revealSecret', map: 'vault', secret }).maps.vault?.found).toEqual({
      [secret]: [EVERYONE],
    });
    const read = state.maps.vault ? readMapText(mapToText(state.maps.vault)) : 'bad_text';
    expect(typeof read === 'object' && mapFromText('copy', read).secrets).toEqual(
      state.maps.vault?.secrets,
    );
    const old = testCampaign();
    const maps = Object.fromEntries(
      Object.entries(arena().maps).map(([id, { secrets: _, found: __, ...rest }]) => [id, rest]),
    );
    expect(
      restoreState(JSON.stringify({ version: 28, state: { ...old, maps } }))?.maps.field?.secrets,
    ).toEqual([]);
  });
});

function fail(): never {
  throw new Error('missing');
}

describe('secret passages (Mechanics 6.6)', () => {
  it('hide behind a secret door as wall, and open as floor with it', () => {
    const base = arena();
    const tunnel = mapFromText('tunnel', { name: 'Túnel', rows: ['#####', '#####', '.....'] });
    let state = play(
      { ...base, maps: { ...base.maps, tunnel } },
      {
        type: 'placeSecret',
        map: 'tunnel',
        tile: { x: 0, y: 1 },
        kind: 'door',
        difficulty: 10,
        damage: 0,
        size: 0,
      },
      {
        type: 'placeSecret',
        map: 'tunnel',
        tile: { x: 1, y: 1 },
        kind: 'door',
        difficulty: 30,
        damage: 0,
        size: 0,
      },
      {
        type: 'placeSecret',
        map: 'tunnel',
        tile: { x: 2, y: 1 },
        kind: 'door',
        difficulty: 30,
        damage: 0,
        size: 0,
      },
    );
    const [door, first, second] = state.maps.tunnel?.secrets.map((each) => each.id) ?? [];
    state = play(
      state,
      { type: 'linkSecret', map: 'tunnel', lever: door ?? '', target: first ?? '' },
      { type: 'linkSecret', map: 'tunnel', lever: door ?? '', target: second ?? '' },
      { type: 'revealSecret', map: 'tunnel', secret: door ?? '' },
    );
    const seen = mapSeenBy(state.maps.tunnel ?? tunnel, HERO);
    expect(seen.tiles.slice(5, 10)).toBe('+..##');
  });
});

describe('the map each character sees (Mechanics 6.6)', () => {
  it('is worked out once per map and viewer', () => {
    const map = mapFromText('cached', { name: 'Cau', rows: ['#####', '#...#', '#####'] });
    expect(mapSeenBy(map, 'hero')).toBe(mapSeenBy(map, 'hero'));
    expect(mapSeenBy(map, EVERYONE)).toBe(mapSeenBy(map, EVERYONE));
  });
});
