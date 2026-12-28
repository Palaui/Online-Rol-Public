import { describe, expect, it } from 'vitest';
import { withNewContent } from '../../../src/content/newContent.ts';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { type Decision, leading, tally } from '../../../src/core/decisions/decisions.ts';
import { seatOf } from '../../../src/core/online/seats.ts';
import { playAt, type Table } from '../../../src/core/online/table.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const HEART = 'decision_vein_heart';

function ready(character: Character): Character {
  const { creating: _, ...built } = character;
  return built;
}

function master(): GameState {
  const state = sampleCampaign();
  return {
    ...state,
    profile: 'master',
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => [id, ready(character)]),
    ),
  };
}

function decision(state: GameState, id = HEART): Decision {
  const found = state.decisions[id];
  if (!found) {
    throw new Error(`no ${id}`);
  }
  return found;
}

describe('group decisions (Mechanics 4.12)', () => {
  it('ships the four decisions of the valley ready for the master to open', () => {
    const state = master();
    expect(Object.keys(state.decisions)).toEqual([
      'decision_ferran_deal',
      'decision_vein_heart',
      'decision_engolidor_side',
      'decision_engolidor_end',
    ]);
    expect(Object.values(state.decisions).every((each) => each.status === 'draft')).toBe(true);
    const { decisions: _, ...older } = state;
    const restored = restoreState(JSON.stringify({ version: 57, state: older }));
    expect(restored?.decisions).toEqual({});
    expect(restored && Object.keys(withNewContent(restored).decisions)).toHaveLength(4);
  });

  it('lets each character vote once the master opens it, and counts the votes', () => {
    const open = play(master(), { type: 'openDecision', decision: HEART });
    expect(open.log.at(-1)?.kind).toBe('decision_open');
    const voted = play(
      open,
      { type: 'voteDecision', decision: HEART, character: SAMPLE_CHARACTER, option: 'stop' },
      { type: 'voteDecision', decision: HEART, character: 'character_greta', option: 'stop' },
      { type: 'voteDecision', decision: HEART, character: 'character_lluc', option: 'break' },
      { type: 'voteDecision', decision: HEART, character: 'character_lluc', option: 'nope' },
    );
    expect(tally(decision(voted))).toEqual({ use: 0, stop: 2, break: 1 });
    expect(leading(decision(voted))).toBe('stop');
    expect(restoreState(serializeState(voted))?.decisions).toEqual(voted.decisions);
  });

  it('closes on the master’s word and moves the reputation of the chosen option', () => {
    const open = play(master(), { type: 'openDecision', decision: HEART });
    const asPlayer = { ...open, profile: 'player' as const };
    expect(play(asPlayer, { type: 'closeDecision', decision: HEART, option: 'stop' })).toBe(
      asPlayer,
    );
    const closed = play(open, { type: 'closeDecision', decision: HEART, option: 'stop' });
    expect(decision(closed).status).toBe('closed');
    expect(decision(closed).chosen).toBe('stop');
    expect(closed.reputation).toEqual({ balance: 30, order: -20, vein: 25 });
    expect(closed.log.map((entry) => entry.kind)).toContain('decision_closed');
    expect(
      play(closed, {
        type: 'voteDecision',
        decision: HEART,
        character: SAMPLE_CHARACTER,
        option: 'use',
      }),
    ).toBe(closed);
  });

  it('only keeps drafts that make sense, and never edits one already open', () => {
    const state = master();
    const draft = decision(state);
    const lonely = { ...draft, options: draft.options.slice(0, 1) };
    expect(play(state, { type: 'saveDecision', decision: lonely })).toBe(state);
    const open = play(state, { type: 'openDecision', decision: HEART });
    expect(play(open, { type: 'saveDecision', decision: { ...draft, question: 'Res?' } })).toBe(
      open,
    );
  });

  it('lets a player vote only for their own character on the server', () => {
    const state = play(master(), { type: 'openDecision', decision: HEART });
    const nil = state.characters[SAMPLE_CHARACTER];
    if (!nil) {
      throw new Error('no Nil');
    }
    const table: Table = { shared: state, personal: {} };
    const seat = seatOf('nil');
    if (!seat) {
      throw new Error('no seat');
    }
    const own: Action = {
      type: 'voteDecision',
      decision: HEART,
      character: SAMPLE_CHARACTER,
      option: 'use',
    };
    expect(playAt(table, seat, own).kind).toBe('changed');
    expect(playAt(table, seat, { ...own, character: 'character_greta' } as Action)).toEqual({
      kind: 'refused',
      reason: 'not_allowed',
    });
    expect(playAt(table, seat, { type: 'closeDecision', decision: HEART, option: 'use' })).toEqual({
      kind: 'refused',
      reason: 'no_change',
    });
  });
});
