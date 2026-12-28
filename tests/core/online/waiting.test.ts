import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { isWaiting, waitingCharacters } from '../../../src/core/character/creation.ts';
import { seatOf } from '../../../src/core/online/seats.ts';
import { playAt, type Table } from '../../../src/core/online/table.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const HEART = 'gem_passive_brave_heart';
const SIX_HEARTS = [HEART, HEART, HEART, HEART, HEART, HEART];
const MASTER = seatOf('master');
const NIL = seatOf('nil');

function seats() {
  if (!MASTER || !NIL) {
    throw new Error('no seats');
  }
  return { master: MASTER, nil: NIL };
}

function built(table: Table, character: string): Table {
  const { nil } = seats();
  let next = table;
  for (const action of [
    { type: 'chooseStart', character, passives: SIX_HEARTS, weapon: 0 },
    { type: 'finishCreation', character },
  ] as const) {
    const outcome = playAt(next, nil, action);
    if (outcome.kind !== 'changed') {
      throw new Error(`refused ${action.type}`);
    }
    next = outcome.table;
  }
  return next;
}

function table(): Table {
  const fresh = sampleCampaign();
  const nil = fresh.characters[SAMPLE_CHARACTER];
  if (!nil) {
    throw new Error('missing Nil');
  }
  const shared: GameState = {
    ...fresh,
    profile: 'master',
    playMode: 'role',
    characters: { ...fresh.characters, [SAMPLE_CHARACTER]: { ...nil, player: 'nil' } },
  };
  return { shared, personal: {} };
}

describe('waiting to come in (Mechanics 3.5)', () => {
  it('leaves a player who finishes their character waiting, with a line in the log', () => {
    const ready = built(table(), SAMPLE_CHARACTER);
    const nil = ready.shared.characters[SAMPLE_CHARACTER];
    expect(nil?.creating).toBeUndefined();
    expect(isWaiting(nil)).toBe(true);
    expect(ready.shared.log.at(-1)?.kind).toBe('character_ready');
  });

  it('lets the waiting player only change their look until the master lets them in', () => {
    const { master, nil } = seats();
    const ready = built(table(), SAMPLE_CHARACTER);
    const touch: Action = {
      type: 'touchSlot',
      slot: { character: SAMPLE_CHARACTER, area: 'passives', index: 0 },
    };
    expect(playAt(ready, nil, touch)).toEqual({ kind: 'refused', reason: 'not_allowed' });
    const admit: Action = { type: 'admitCharacter', character: SAMPLE_CHARACTER };
    expect(playAt(ready, nil, admit)).toEqual({ kind: 'refused', reason: 'not_allowed' });
    const inside = playAt(ready, master, admit);
    if (inside.kind !== 'changed') {
      throw new Error('the master could not let Nil in');
    }
    expect(isWaiting(inside.table.shared.characters[SAMPLE_CHARACTER])).toBe(false);
    expect(inside.table.shared.log.at(-1)?.kind).toBe('character_admitted');
    expect(playAt(inside.table, nil, touch).kind).toBe('changed');
  });

  it('lets everyone waiting in at once', () => {
    const { master } = seats();
    const ready = built(table(), SAMPLE_CHARACTER);
    const greta = ready.shared.characters.character_greta;
    if (!greta) {
      throw new Error('missing Greta');
    }
    const shared: GameState = {
      ...ready.shared,
      characters: {
        ...ready.shared.characters,
        character_greta: { ...greta, creating: undefined, waiting: true },
      },
    };
    expect(waitingCharacters(shared)).toHaveLength(2);
    const everyone = playAt({ ...ready, shared }, master, { type: 'admitEveryone' });
    if (everyone.kind !== 'changed') {
      throw new Error('refused');
    }
    expect(waitingCharacters(everyone.table.shared)).toEqual([]);
  });

  it('never makes the master or a single-player game wait', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    const done = [
      {
        type: 'chooseStart',
        character: SAMPLE_CHARACTER,
        passives: SIX_HEARTS,
        weapon: 0,
      },
      { type: 'finishCreation', character: SAMPLE_CHARACTER },
    ] as const;
    const asMaster = done.reduce<GameState>(reduce, state);
    expect(isWaiting(asMaster.characters[SAMPLE_CHARACTER])).toBe(false);
    const alone = done.reduce<GameState>(reduce, {
      ...state,
      profile: 'player',
      playMode: 'videogame',
    });
    expect(isWaiting(alone.characters[SAMPLE_CHARACTER])).toBe(false);
  });
});
