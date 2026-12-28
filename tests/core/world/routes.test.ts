import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import type { Place, WorldPath } from '../../../src/core/world/places.ts';
import { routeFromHere } from '../../../src/core/world/routes.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

function chain(): GameState {
  const base = sampleCampaign();
  const model = Object.values(base.places)[0] as Place;
  const place = (id: string, x: number): Place => ({
    ...model,
    id,
    name: id,
    tile: { x, y: 2 },
    discovered: true,
  });
  const path = (id: string, from: string, to: string, minutes: number): WorldPath => ({
    id,
    from,
    to,
    minutes,
    discovered: true,
  });
  return {
    ...base,
    profile: 'master',
    places: { a: place('a', 1), b: place('b', 4), c: place('c', 7), d: place('d', 10) },
    paths: {
      ab: path('ab', 'a', 'b', 60),
      bc: path('bc', 'b', 'c', 60),
      ac: path('ac', 'a', 'c', 300),
      cd: { ...path('cd', 'c', 'd', 60), discovered: false },
    },
    journey: { ...base.journey, place: 'a' },
  };
}

describe('travelling along a route (answers 341 A to 344 B)', () => {
  it('finds the quickest way over known paths only, never to a place not found', () => {
    const state = chain();
    expect(routeFromHere(state, 'c')).toEqual({
      legs: ['ab', 'bc'],
      stops: ['b', 'c'],
      minutes: 120,
    });
    expect(routeFromHere(state, 'd')).toBeNull();
    const atC = { ...state, journey: { ...state.journey, place: 'c' } };
    expect(routeFromHere(atC, 'd')).toBeNull();
  });

  it('stops at every place on the way and goes on when the master says so', () => {
    const start = chain();
    const halfway = reduce(start, { type: 'travelTo', place: 'c' });
    expect(halfway.journey.place).toBe('b');
    expect(halfway.journey.heading).toEqual({ to: 'c', votes: {} });
    expect(halfway.journey.time).toBe(start.journey.time + 60);
    const there = reduce(halfway, { type: 'routeChoice', choice: 'go' });
    expect(there.journey.place).toBe('c');
    expect(there.journey.heading).toBeUndefined();
    const stayed = reduce(halfway, { type: 'routeChoice', choice: 'stop' });
    expect(stayed.journey.place).toBe('b');
    expect(stayed.journey.heading).toBeUndefined();
  });

  it.each(['videogame', 'role'] as const)(
    'lets the players vote at the stops in %s mode, staying on a tie',
    (playMode) => {
      const hero = testCampaign().characters[HERO];
      if (!hero) {
        throw new Error('no hero');
      }
      const start: GameState = {
        ...chain(),
        playMode,
        profile: 'player',
        characters: { one: { ...hero, id: 'one' }, two: { ...hero, id: 'two' } },
      };
      const halfway = {
        ...reduce({ ...start, profile: 'master' }, { type: 'travelTo', place: 'c' }),
        profile: 'player' as const,
      };
      expect(halfway.journey.place).toBe('b');
      expect(reduce(halfway, { type: 'routeChoice', choice: 'go' })).toBe(halfway);
      const one = reduce(
        { ...halfway, profile: 'player' },
        { type: 'routeChoice', choice: 'go', character: 'one' },
      );
      expect(one.journey.heading?.votes).toEqual({ one: 'go' });
      const tie = reduce(one, { type: 'routeChoice', choice: 'stop', character: 'two' });
      expect(tie.journey.place).toBe('b');
      expect(tie.journey.heading).toBeUndefined();
      const both = reduce(one, { type: 'routeChoice', choice: 'go', character: 'two' });
      expect(both.journey.place).toBe('c');
    },
  );

  it('finds the places seen from where the party arrives, but not along hidden paths', () => {
    const base = chain();
    const start: GameState = {
      ...base,
      places: { ...base.places, d: { ...(base.places.d as Place), discovered: false } },
      paths: {
        ...base.paths,
        de: { ...(base.paths.cd as WorldPath), id: 'de', from: 'c', to: 'e', hidden: true },
      },
    };
    const withE: GameState = {
      ...start,
      places: { ...start.places, e: { ...(start.places.d as Place), id: 'e', discovered: false } },
    };
    expect(reduce(withE, { type: 'travelTo', place: 'd' })).toBe(withE);
    const there = reduce(reduce(withE, { type: 'travelTo', place: 'c' }), {
      type: 'routeChoice',
      choice: 'go',
    });
    expect(there.journey.place).toBe('c');
    expect(there.places.d?.discovered).toBe(true);
    expect(there.paths.cd?.discovered).toBe(true);
    expect(there.places.e?.discovered).toBe(false);
    expect(routeFromHere(there, 'd')?.legs).toEqual(['cd']);
  });
});

describe('a player proposes where to go at the table (Marc, 2026-11-03)', () => {
  const hero = testCampaign().characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  const table: GameState = {
    ...chain(),
    playMode: 'role',
    profile: 'player',
    characters: Object.fromEntries(
      ['one', 'two', 'three', 'four'].map((id) => [id, { ...hero, id, player: id }]),
    ),
  };
  const vote = (state: GameState, character: string, choice: 'go' | 'stop') =>
    reduce(state, { type: 'travelVote', choice, character });

  it('cannot move the party alone, but opens a vote with their own yes', () => {
    expect(reduce(table, { type: 'travelTo', place: 'b' })).toBe(table);
    const proposed = reduce(table, { type: 'proposeTravel', place: 'b', character: 'one' });
    expect(proposed.journey.place).toBe('a');
    expect(proposed.journey.proposal).toEqual({ to: 'b', by: 'one', votes: { one: 'go' } });
  });

  it('goes when more than half accept, and stays on a tie', () => {
    const proposed = reduce(table, { type: 'proposeTravel', place: 'b', character: 'one' });
    const two = vote(proposed, 'two', 'go');
    expect(two.journey.place).toBe('a');
    expect(vote(two, 'three', 'go').journey.place).toBe('b');
    expect(vote(two, 'three', 'go').journey.proposal).toBeUndefined();
    const tie = vote(vote(two, 'three', 'stop'), 'four', 'stop');
    expect(tie.journey.place).toBe('a');
    expect(tie.journey.proposal).toBeUndefined();
  });

  it('is dropped as soon as it can no longer pass, and the master can settle it', () => {
    const proposed = reduce(table, { type: 'proposeTravel', place: 'b', character: 'one' });
    const refused = vote(vote(proposed, 'two', 'stop'), 'three', 'stop');
    expect(refused.journey.proposal).toBeUndefined();
    const settled = reduce(
      { ...proposed, profile: 'master' },
      { type: 'travelVote', choice: 'go' },
    );
    expect(settled.journey.place).toBe('b');
  });

  it('goes at once for a party of one, and only in role mode', () => {
    const alone = { ...table, characters: { one: { ...hero, id: 'one', player: 'one' } } };
    expect(
      reduce(alone, { type: 'proposeTravel', place: 'b', character: 'one' }).journey.place,
    ).toBe('b');
    const videogame = { ...table, playMode: 'videogame' as const };
    expect(reduce(videogame, { type: 'proposeTravel', place: 'b', character: 'one' })).toBe(
      videogame,
    );
  });
});

describe('older saves (answer 352 A)', () => {
  it('find the places seen from where the party already is', () => {
    const base = chain();
    const old = {
      ...base,
      journey: { ...base.journey, place: 'c' },
      places: { ...base.places, d: { ...(base.places.d as Place), discovered: false } },
    };
    const restored = restoreState(JSON.stringify({ version: 60, state: old }));
    expect(restored?.places.d?.discovered).toBe(true);
    expect(restored?.paths.cd?.discovered).toBe(true);
  });
});
