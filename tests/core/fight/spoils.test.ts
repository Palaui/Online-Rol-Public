import { describe, expect, it } from 'vitest';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

function wonFight(profile: 'master' | 'player' = 'master'): GameState {
  const state: GameState = {
    ...testCampaign(),
    profile: 'master',
    fight: {
      map: 'field',
      round: 2,
      fighters: [],
      surprise: [],
      order: [],
      turn: -1,
      defeated: ['wolf'],
      exploring: false,
    },
  };
  const ended = reduce(state, {
    type: 'endFight',
    pieces: [
      { kind: 'gem', gem: 'coin' },
      { kind: 'weapon', weapon: 'sword' },
    ],
    rolls: [
      {
        who: 'Llop',
        at: 1,
        reason: 'Botí',
        spec: { count: 1, sides: 20, modifier: 0 },
        faces: [14],
      },
    ],
  });
  return { ...ended, profile };
}

describe('spoils (Mechanics 5.11)', () => {
  it('turn the drop of a fight into spoils and write the loot rolls down', () => {
    const state = wonFight();
    expect(state.fight).toBeNull();
    expect(state.spoils).toEqual([
      { kind: 'gem', gem: 'coin' },
      { kind: 'weapon', weapon: 'sword', gems: [null, null] },
    ]);
    expect(state.rolls.at(-1)).toMatchObject({ who: 'Llop', reason: 'Botí', faces: [14] });
  });

  it('are taken by a player into the first free slot of their own bank', () => {
    const taken = reduce(wonFight('player'), { type: 'takeSpoil', character: HERO, index: 1 });
    expect(taken.characters[HERO]?.bank[2]).toMatchObject({ kind: 'weapon', weapon: 'sword' });
    expect(taken.spoils).toEqual([{ kind: 'gem', gem: 'coin' }]);
    const full = reduce(taken, { type: 'takeSpoil', character: HERO, index: 0 });
    expect(full).toBe(taken);
  });

  it('keep only the last find: a new one replaces what was left unclaimed (answer 732)', () => {
    const left = wonFight();
    const again = reduce(
      {
        ...left,
        fight: {
          map: 'field',
          round: 2,
          fighters: [],
          surprise: [],
          order: [],
          turn: -1,
          defeated: ['wolf'],
          exploring: false,
        },
      },
      { type: 'endFight', pieces: [{ kind: 'gem', gem: 'tough' }], rolls: [] },
    );
    expect(again.spoils).toEqual([{ kind: 'gem', gem: 'tough' }]);
    const empty = reduce(
      {
        ...left,
        fight: {
          map: 'field',
          round: 2,
          fighters: [],
          surprise: [],
          order: [],
          turn: -1,
          defeated: ['wolf'],
          exploring: false,
        },
      },
      { type: 'endFight', pieces: [], rolls: [] },
    );
    expect(empty.spoils).toEqual(left.spoils);
  });

  it('cannot be taken into somebody else bank by a player', () => {
    const state = wonFight('player');
    expect(reduce(state, { type: 'takeSpoil', character: 'other', index: 0 })).toBe(state);
  });

  it('are equipped into the first free slot that takes them, or not at all', () => {
    const state: GameState = {
      ...wonFight('player'),
      spoils: [
        { kind: 'gem', gem: 'tough' },
        { kind: 'gem', gem: 'coin' },
        { kind: 'weapon', weapon: 'sword', gems: [null, null] },
      ],
    };
    const equipped = reduce(state, { type: 'equipSpoil', character: HERO, index: 0 });
    expect(equipped.characters[HERO]?.passives[1]).toEqual({ kind: 'gem', gem: 'tough' });
    expect(equipped.spoils).toHaveLength(2);
    expect(reduce(equipped, { type: 'equipSpoil', character: HERO, index: 0 })).toBe(equipped);
    expect(reduce(equipped, { type: 'equipSpoil', character: HERO, index: 1 })).toBe(equipped);
    expect(reduce(state, { type: 'equipSpoil', character: 'other', index: 0 })).toBe(state);
  });

  it('are never thrown away, and a full bank makes room by throwing one of its pieces (answer 732)', () => {
    const state = wonFight('player');
    const roomless = reduce(state, { type: 'takeSpoil', character: HERO, index: 1 });
    expect(roomless.characters[HERO]?.bank.includes(null)).toBe(false);
    const room = reduce(roomless, { type: 'dropFromBank', character: HERO, index: 0 });
    expect(room.characters[HERO]?.bank[0]).toBeNull();
    expect(reduce(roomless, { type: 'dropFromBank', character: 'other', index: 0 })).toBe(roomless);
    const taken = reduce(room, { type: 'takeSpoil', character: HERO, index: 0 });
    expect(taken.spoils).toEqual([]);
  });
});
