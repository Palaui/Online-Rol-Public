import { describe, expect, it } from 'vitest';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { EVERYONE, foundBy, spotted, withFound } from '../../../src/core/map/secrets.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const MATE = 'mate';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const put = (fighter: string, x: number, y: number): Action => ({
  type: 'moveFighter',
  fighter,
  to: { x, y },
  free: true,
});

function vault(plates = 2): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  const map = mapFromText('vault', {
    name: 'Vault',
    rows: ['#######', '#.....#', '#.....#', '#######', '#.....#'],
    secrets: [
      { kind: 'trap', trap: 'plate', hold: true, tile: { x: 1, y: 1 }, difficulty: 1, links: [3] },
      {
        kind: 'trap',
        trap: 'plate',
        hold: true,
        tile: { x: 5, y: 1 },
        difficulty: 1,
        links: plates > 1 ? [3] : [],
      },
      { kind: 'door', tile: { x: 3, y: 3 }, difficulty: 30 },
    ],
  });
  if (!hero || 'problem' in map) {
    throw new Error('no vault');
  }
  return play(
    {
      ...base,
      characters: { ...base.characters, [MATE]: { ...hero, id: MATE, name: 'Mate' } },
      maps: { vault: map },
    },
    { type: 'startFight', map: 'vault', characters: [HERO, MATE], monsters: [], exploring: true },
    put('fighter_1', 2, 2),
    put('fighter_2', 4, 2),
  );
}

const open = (state: GameState) => foundBy(state.maps.vault ?? vaultMap(), 'secret_3', EVERYONE);
const vaultMap = () => {
  throw new Error('no vault');
};

describe('plates held down (Concept Traps, answer 504 A)', () => {
  it('open their gate only while every one of them is pressed', () => {
    const one = play(vault(), put('fighter_1', 1, 1));
    expect(open(one)).toBe(false);
    const both = play(one, put('fighter_2', 5, 1));
    expect(open(both)).toBe(true);
    expect(both.maps.vault?.sprung).toEqual([]);
  });

  it('shut it again when someone steps off, but never on someone in the gateway', () => {
    const both = play(vault(), put('fighter_1', 1, 1), put('fighter_2', 5, 1));
    expect(open(play(both, put('fighter_2', 4, 2)))).toBe(false);
    const walk = (fighter: string, x: number, y: number): Action => ({
      type: 'moveFighter',
      fighter,
      to: { x, y },
      free: false,
    });
    const held = play(vault(1), put('fighter_1', 1, 1), put('fighter_2', 3, 2));
    expect(open(held)).toBe(true);
    const inside = play(held, walk('fighter_2', 3, 3), walk('fighter_1', 1, 2));
    expect(inside.fight?.fighters[1]?.tile).toEqual({ x: 3, y: 3 });
    expect(open(inside)).toBe(true);
    expect(open(play(inside, walk('fighter_2', 3, 4)))).toBe(false);
  });
});

describe('a lever tied to a gate', () => {
  it('jams it open for good', () => {
    const base = vault(1);
    const withLever = {
      ...base,
      maps: {
        vault: {
          ...(base.maps.vault ?? vaultMap()),
          secrets: [
            ...(base.maps.vault?.secrets ?? []),
            {
              id: 'secret_9',
              kind: 'lever' as const,
              tile: { x: 6, y: 4 },
              difficulty: 1,
              damage: 0,
              size: 0,
              links: ['secret_3'],
              contents: [],
            },
          ],
          found: { secret_9: ['*'] },
        },
      },
    };
    const pulled = play(withLever, put('fighter_1', 5, 4), {
      type: 'useSecret',
      fighter: 'fighter_1',
      tile: { x: 6, y: 4 },
    });
    expect(open(pulled)).toBe(true);
    expect(open(play(pulled, put('fighter_1', 4, 4)))).toBe(true);
  });
});

describe('a plate gate seen by someone', () => {
  it('stays shut for them until the plates are held, and Perception never "finds" it open', () => {
    const base = vault(1);
    const map = base.maps.vault ?? vaultMap();
    const seen = { ...base, maps: { vault: withFound(map, 'secret_3', HERO) } };
    const walked = play(seen, put('fighter_1', 3, 2), {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 3, y: 4 },
      free: false,
    });
    expect(walked.fight?.fighters[0]?.tile).toEqual({ x: 3, y: 2 });
    expect(spotted(map, HERO, { x: 3, y: 2 }, 30, { secret_3: 20 })).not.toContain('secret_3');
  });
});
