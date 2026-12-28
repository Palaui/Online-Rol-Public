import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { changesBetween, withChanges } from '../../../src/core/online/changes.ts';
import { type Seat, seatOf } from '../../../src/core/online/seats.ts';
import { playAt, returnHand, type Table, viewOf } from '../../../src/core/online/table.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const HEART = 'gem_passive_brave_heart';
const SIX_HEARTS = [HEART, HEART, HEART, HEART, HEART, HEART];

function table(): Table {
  const fresh = sampleCampaign();
  const aina = fresh.characters[SAMPLE_CHARACTER];
  if (!aina) {
    throw new Error('missing Nil');
  }
  const shared: GameState = {
    ...fresh,
    characters: { ...fresh.characters, [SAMPLE_CHARACTER]: { ...aina, player: 'nil' } },
  };
  return { shared, personal: {} };
}

const MASTER = seatOf('master');
const NIL = seatOf('nil');
const PERE = seatOf('pere');

describe('the shared campaign on the server (Platforms 2.2)', () => {
  it('knows the master and the players by their login', () => {
    expect(MASTER?.role).toBe('master');
    expect(NIL?.role).toBe('player');
    expect(seatOf('Bad Login')).toBeNull();
    expect(seatOf(undefined)).toBeNull();
  });

  it('shows a player as the player of their own character, whatever they had chosen', () => {
    if (!NIL || !MASTER) {
      throw new Error('no seats');
    }
    const view = viewOf(table(), NIL);
    expect(view.profile).toBe('player');
    expect(view.selected).toBe(SAMPLE_CHARACTER);
    expect(view.playMode).toBe('role');
    expect(viewOf(table(), MASTER).profile).toBe('master');
  });

  it('lets a player build their own character, and nobody else', () => {
    if (!NIL || !PERE) {
      throw new Error('no seats');
    }
    const build = (character: string) =>
      ({ type: 'chooseStart', character, passives: SIX_HEARTS, weapon: 0 }) as const;
    const own = playAt(table(), NIL, build(SAMPLE_CHARACTER));
    expect(own.kind).toBe('changed');
    if (own.kind === 'changed') {
      expect(own.changes.map((change) => [change.field, change.id])).toEqual([
        ['characters', SAMPLE_CHARACTER],
      ]);
    }
    expect(playAt(table(), NIL, build('character_lluc'))).toEqual({
      kind: 'refused',
      reason: 'not_allowed',
    });
    expect(playAt(table(), PERE, build('character_lluc'))).toEqual({
      kind: 'refused',
      reason: 'no_character',
    });
    expect(
      playAt(table(), NIL, { type: 'startNewGame', fresh: sampleCampaign(), mode: 'role' }),
    ).toEqual({ kind: 'refused', reason: 'not_allowed' });
    const into = (character: string) => ({ character, area: 'bank' as const, index: 0 });
    expect(
      playAt(table(), NIL, {
        type: 'moveSlot',
        from: into(SAMPLE_CHARACTER),
        to: into('character_lluc'),
      }),
    ).toEqual({ kind: 'refused', reason: 'not_allowed' });
  });

  it('keeps each one their own hand, out of the shared campaign', () => {
    if (!MASTER) {
      throw new Error('no seat');
    }
    const taken = playAt(table(), MASTER, {
      type: 'takeNew',
      piece: { kind: 'gem', gem: HEART },
    });
    expect(taken.kind).toBe('changed');
    if (taken.kind === 'changed') {
      expect(taken.hand).toEqual({ kind: 'gem', gem: HEART });
      expect(taken.table.shared.hand).toBe(table().shared.hand);
      expect(taken.changes).toEqual([]);
    }
  });

  it('sends only what changed, and the changes rebuild the same campaign', () => {
    const before = table().shared;
    const aina = before.characters[SAMPLE_CHARACTER];
    if (!aina) {
      throw new Error('missing Nil');
    }
    const { character_lluc: _, ...rest } = before.characters;
    const after: GameState = {
      ...before,
      characters: { ...rest, [SAMPLE_CHARACTER]: { ...aina, wounds: 3 } },
      spoils: [{ kind: 'gem', gem: HEART }],
      selected: 'character_greta',
    };
    const changes = changesBetween(before, after);
    expect(changes.map((change) => [change.field, change.id, change.gone])).toEqual([
      ['characters', SAMPLE_CHARACTER, undefined],
      ['characters', 'character_lluc', true],
      ['spoils', undefined, undefined],
    ]);
    const rebuilt = withChanges(before, JSON.parse(JSON.stringify(changes)));
    expect(rebuilt).toEqual({ ...after, selected: before.selected });
  });
});

describe('crafted messages from a player (Platforms 2.2)', () => {
  const crafted = (action: unknown) => {
    if (!NIL) {
      throw new Error('no seat');
    }
    return playAt(table(), NIL, action as Action);
  };

  it('are refused instead of crashing the server', () => {
    expect(crafted({ type: 'touchSlot' }).kind).toBe('refused');
    expect(crafted({ type: 'moveSlot', from: null }).kind).toBe('refused');
  });

  it('cannot pass text where a slot, an index or a stock item goes', () => {
    expect(
      crafted({ type: 'sellToVendor', character: SAMPLE_CHARACTER, slot: '0', vendor: 'v' }),
    ).toEqual({ kind: 'refused', reason: 'not_allowed' });
    expect(crafted({ type: 'takeSpoil', character: SAMPLE_CHARACTER, index: '0' }).kind).toBe(
      'refused',
    );
    expect(crafted({ type: 'buyFromVendor', character: SAMPLE_CHARACTER, item: -1 }).kind).toBe(
      'refused',
    );
  });

  it('cannot name another character hidden in a list', () => {
    expect(crafted({ type: 'merge', character: ['character_lluc'], slots: [], face: 1 })).toEqual({
      kind: 'refused',
      reason: 'not_allowed',
    });
  });

  it('cannot start a new game, not even from the master', () => {
    if (!MASTER) {
      throw new Error('no seat');
    }
    expect(
      playAt(table(), MASTER, { type: 'startNewGame', fresh: sampleCampaign() } as Action),
    ).toEqual({ kind: 'refused', reason: 'not_allowed' });
  });
});

describe('a piece left in the hand (Platforms 2.2)', () => {
  it('goes back to the first free slot of the bank when the player leaves', () => {
    if (!NIL) {
      throw new Error('no seat');
    }
    const begun = startedCampaign();
    const nilBefore = begun.characters[SAMPLE_CHARACTER];
    if (!nilBefore) {
      throw new Error('no Nil');
    }
    const start: Table = {
      shared: {
        ...begun,
        characters: { ...begun.characters, [SAMPLE_CHARACTER]: { ...nilBefore, player: 'nil' } },
      },
      personal: {},
    };
    const nil = start.shared.characters[SAMPLE_CHARACTER];
    if (!nil) {
      throw new Error('no Nil');
    }
    const shard = { kind: 'gem', gem: 'gem_money_shard' } as const;
    const stocked: Table = {
      ...start,
      shared: {
        ...start.shared,
        characters: {
          ...start.shared.characters,
          [SAMPLE_CHARACTER]: { ...nil, bank: nil.bank.map((_, at) => (at === 1 ? shard : null)) },
        },
      },
    };
    const held = playAt(stocked, NIL, {
      type: 'touchSlot',
      slot: { character: SAMPLE_CHARACTER, area: 'bank', index: 1 },
    });
    if (held.kind !== 'changed') {
      throw new Error('not held');
    }
    expect(held.hand).toEqual(shard);
    const back = returnHand(held.table, NIL);
    expect(back?.kind).toBe('changed');
    expect(
      back?.kind === 'changed' && back.table.shared.characters[SAMPLE_CHARACTER]?.bank[0],
    ).toEqual(shard);
    expect(back?.kind === 'changed' && back.hand).toBeNull();
    expect(returnHand(stocked, NIL)).toBeNull();
  });
});

describe('the campaign’s play mode on the server (Platforms 2.2)', () => {
  it('lets only the master change it, and lets the players play the whole party in the videogame', () => {
    if (!NIL || !MASTER) {
      throw new Error('no seats');
    }
    expect(playAt(table(), NIL, { type: 'setPlayMode', mode: 'videogame' })).toEqual({
      kind: 'refused',
      reason: 'not_allowed',
    });
    const switched = playAt(table(), MASTER, { type: 'setPlayMode', mode: 'videogame' });
    if (switched.kind !== 'changed') {
      throw new Error('not switched');
    }
    expect(switched.changes).toContainEqual({ field: 'playMode', value: 'videogame' });
    expect(viewOf(switched.table, MASTER).playMode).toBe('videogame');
    expect(viewOf(switched.table, NIL).playMode).toBe('videogame');
    const built = playAt(switched.table, NIL, {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: 0,
    });
    expect(built.kind === 'changed' && built.table.shared.playMode).toBe('videogame');
  });
});

describe('a group of players in the videogame (Platforms 2.2, answer 334 A)', () => {
  const started = (mode: GameState['playMode']): Table => {
    const state = startedCampaign();
    const nil = state.characters.character_nil;
    if (!nil) {
      throw new Error('missing Nil');
    }
    return {
      shared: {
        ...state,
        playMode: mode,
        characters: { ...state.characters, character_nil: { ...nil, player: 'nil' } },
      },
      personal: {},
    };
  };
  const explore: Action = {
    type: 'startFight',
    map: 'map_riudarenes_market',
    characters: ['character_nil', 'character_lluc', 'character_greta'],
    monsters: [],
    exploring: true,
  };

  it('lets any player run the whole party, with no master', () => {
    if (!NIL) {
      throw new Error('no seats');
    }
    const entered = playAt(started('videogame'), NIL, explore);
    expect(entered.kind).toBe('changed');
    const greta = entered.kind === 'changed' ? entered.table.shared.fight?.fighters[2] : undefined;
    expect(greta?.source).toEqual({ kind: 'character', id: 'character_greta' });
    expect(playAt(started('role'), NIL, explore).kind).toBe('refused');
  });

  it('seats each player on their own character, so a second player can vote to leave (playtest)', () => {
    const LLUC = seatOf('lluc');
    if (!NIL || !LLUC) {
      throw new Error('no seats');
    }
    const start = started('videogame');
    const lluc = start.shared.characters.character_lluc;
    if (!lluc) {
      throw new Error('missing Lluc');
    }
    const both: Table = {
      ...start,
      shared: {
        ...start.shared,
        characters: {
          ...start.shared.characters,
          character_lluc: { ...lluc, player: 'lluc' },
        },
      },
    };
    const entered = playAt(both, NIL, explore);
    if (entered.kind !== 'changed' || !entered.table.shared.fight) {
      throw new Error('no exploration');
    }
    const asked: Table = {
      ...entered.table,
      shared: {
        ...entered.table.shared,
        fight: { ...entered.table.shared.fight, leaving: { by: 'character_nil', votes: {} } },
      },
    };
    expect(viewOf(asked, LLUC).selected).toBe('character_lluc');
    const vote: Action = { type: 'leaveChoice', choice: 'go', character: 'character_lluc' };
    const voted = playAt(asked, LLUC, vote);
    expect(voted.kind === 'changed' && voted.table.shared.fight?.leaving?.votes).toEqual({
      character_lluc: 'go',
    });
    const carried = playAt(asked, LLUC, { type: 'selectCharacter', id: 'character_greta' });
    if (carried.kind !== 'changed') {
      throw new Error('selection refused');
    }
    expect(viewOf(carried.table, LLUC).selected).toBe('character_greta');
    expect(viewOf(carried.table, NIL).selected).toBe('character_nil');
    expect(playAt(both, LLUC, { type: 'selectCharacter', id: 'character_nobody' }).kind).toBe(
      'refused',
    );
  });
});

describe('a player acting online (review)', () => {
  const LLUC = seatOf('lluc');

  function playing(): Table {
    const started = startedCampaign();
    const characters = Object.fromEntries(
      Object.entries(started.characters).map(([id, being]) => [
        id,
        { ...being, player: id.replace('character_', '') },
      ]),
    );
    return { shared: { ...started, characters }, personal: {} };
  }

  function playedThrough(start: Table, steps: readonly [Seat | null, Action][]): Table {
    return steps.reduce((now, [seat, action]) => {
      if (!seat) {
        throw new Error('no seat');
      }
      const outcome = playAt(now, seat, action);
      if (outcome.kind !== 'changed') {
        throw new Error(`${action.type} was ${outcome.reason}`);
      }
      return outcome.table;
    }, start);
  }

  it('keeps the notes, secret lines and secret results the player cannot see', () => {
    const secret = playedThrough(playing(), [
      [
        MASTER,
        { type: 'sendNote', id: 'note_1', to: ['character_lluc'], text: 'Només tu.', at: 1 },
      ],
      [
        MASTER,
        {
          type: 'askRoll',
          id: 'roll_1',
          characters: [SAMPLE_CHARACTER, 'character_lluc'],
          stat: 'perception',
          difficulty: 10,
          secret: true,
          at: 2,
        },
      ],
      [LLUC, { type: 'answerRoll', request: 'roll_1', character: 'character_lluc', face: 7 }],
    ]);
    const secretLines = secret.shared.log.filter((entry) => entry.secret).length;
    expect(secretLines).toBeGreaterThan(0);
    const done = playedThrough(secret, [
      [NIL, { type: 'answerRoll', request: 'roll_1', character: SAMPLE_CHARACTER, face: 12 }],
    ]);
    expect(done.shared.notes.map((note) => note.id)).toEqual(['note_1']);
    expect(done.shared.log.filter((entry) => entry.secret).length).toBeGreaterThan(secretLines);
    expect(Object.keys(done.shared.rollRequests[0]?.results ?? {}).sort()).toEqual([
      'character_lluc',
      SAMPLE_CHARACTER,
    ]);
  });

  it('never shows players a hidden voice line or the encounter the master has ready', () => {
    const base = playing();
    const shared: GameState = {
      ...base.shared,
      voices: { 'map_riudarenes_market/person_1': { shown: false, line: 'Secret' } },
      journey: { ...base.shared.journey, waylaid: { path: 'path_4', offered: 'map_goat_meadow' } },
    };
    if (!NIL || !MASTER) {
      throw new Error('no seats');
    }
    const seen = viewOf({ shared, personal: {} }, NIL);
    expect(seen.voices['map_riudarenes_market/person_1']).toEqual({ shown: false });
    expect(seen.journey.waylaid).toEqual({ path: 'path_4', offered: null });
    const master = viewOf({ shared, personal: {} }, MASTER);
    expect(master.journey.waylaid?.offered).toBe('map_goat_meadow');
  });
});
