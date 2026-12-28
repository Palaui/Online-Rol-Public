import { describe, expect, it } from 'vitest';
import { forPlayer, waitingRolls } from '../../../src/core/master/requests.ts';
import { changesFor } from '../../../src/core/online/personal.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function party(): GameState {
  const base = testCampaign();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return {
    ...base,
    profile: 'master',
    characters: { ...base.characters, other: { ...hero, id: 'other', name: 'Other' } },
  };
}

const ask = (secret: boolean): Action => ({
  type: 'askRoll',
  id: 'roll_1',
  characters: [HERO, 'other'],
  stat: 'initiative',
  difficulty: 12,
  secret,
  at: 1,
});

describe('rolls the master asks for (answer 389 A)', () => {
  it('wait for each character asked until they roll, adding the stat', () => {
    const asked = play(party(), ask(false));
    expect(waitingRolls(asked, HERO)).toHaveLength(1);
    const rolled = play(
      { ...asked, profile: 'player' },
      {
        type: 'answerRoll',
        request: 'roll_1',
        character: HERO,
        face: 10,
      },
    );
    expect(rolled.rollRequests[0]?.results[HERO]).toEqual({ face: 10, total: 13 });
    expect(waitingRolls(rolled, HERO)).toEqual([]);
    expect(rolled.log.at(-1)).toMatchObject({
      kind: 'roll_answered',
      params: { total: 13, outcome: 'pass' },
    });
    const twice = play(rolled, { type: 'answerRoll', request: 'roll_1', character: HERO, face: 2 });
    expect(twice).toBe(rolled);
    const forOther = play(rolled, {
      type: 'answerRoll',
      request: 'roll_1',
      character: 'other',
      face: 2,
    });
    expect(forOther).toBe(rolled);
  });

  it('can only be asked and closed by the master', () => {
    const player = { ...party(), profile: 'player' as const };
    expect(play(player, ask(false))).toBe(player);
    const asked = play(party(), ask(false));
    expect(play(asked, { type: 'closeRoll', request: 'roll_1' }).rollRequests).toEqual([]);
  });

  it('keep a secret result and its log line from the players', () => {
    const rolled = play(play(party(), ask(true)), {
      type: 'answerRoll',
      request: 'roll_1',
      character: HERO,
      face: 4,
    });
    expect(rolled.log.at(-1)?.secret).toBe(true);
    const seen = forPlayer(rolled, HERO);
    expect(seen.rollRequests[0]?.results).toEqual({});
    expect(seen.rollRequests[0]?.answered).toEqual([HERO]);
    expect(seen.log.some((entry) => entry.secret)).toBe(false);
    expect(forPlayer(rolled, HERO).log).toBe(seen.log);
  });
});

describe('notes from the master (answer 390 A)', () => {
  it('reach only the characters they are sent to, and the whole group when sent to all', () => {
    const sent = play(
      party(),
      { type: 'sendNote', id: 'note_1', to: [HERO], text: ' Només tu veus la inscripció. ', at: 1 },
      { type: 'sendNote', id: 'note_2', to: [HERO, 'other'], text: 'Anteriorment…', at: 2 },
    );
    expect(sent.notes.map((note) => note.text)).toEqual([
      'Només tu veus la inscripció.',
      'Anteriorment…',
    ]);
    expect(forPlayer(sent, 'other').notes.map((note) => note.id)).toEqual(['note_2']);
    expect(forPlayer(sent, HERO).notes).toBe(sent.notes);
    const changes = changesFor([{ field: 'notes', value: sent.notes }], sent, {
      login: 'other',
      role: 'player',
    });
    expect(changes[0]?.value).toEqual([]);
    expect(play(sent, { type: 'deleteNote', note: 'note_1' }).notes).toHaveLength(1);
  });

  it('are never empty, and only the master sends them', () => {
    const state = party();
    expect(play(state, { type: 'sendNote', id: 'n', to: [HERO], text: '  ', at: 1 })).toBe(state);
    const player = { ...state, profile: 'player' as const };
    expect(play(player, { type: 'sendNote', id: 'n', to: [HERO], text: 'Hola', at: 1 })).toBe(
      player,
    );
  });
});
