import { describe, expect, it } from 'vitest';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import {
  type LaterLine,
  MOST_LATER_LINES,
  personFits,
  personOn,
} from '../../../src/core/map/people.ts';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import { sayingOf } from '../../../src/core/quests/quests.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MARKET = 'map_riudarenes_market';
const QUIM = 'person_innkeeper';
const SIDE = 'decision_engolidor_side';
const spared: LaterLine = {
  decision: SIDE,
  option: 'balance',
  says: 'Diuen que l’Engolidor dorm.',
};
const killed: LaterLine = {
  decision: SIDE,
  option: 'order',
  says: 'Diuen que l’Engolidor és mort.',
};

function withLines(chosen?: string): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const quim = personOn(base, MARKET, QUIM);
  if (!quim) {
    throw new Error('no innkeeper');
  }
  const saved = reduce(base, {
    type: 'savePerson',
    map: MARKET,
    person: { ...quim, later: [spared, killed] },
  });
  const decision = saved.decisions[SIDE];
  return chosen && decision
    ? {
        ...saved,
        decisions: { ...saved.decisions, [SIDE]: { ...decision, status: 'closed', chosen } },
      }
    : saved;
}

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const says = (state: GameState) => {
  const quim = personOn(state, MARKET, QUIM);
  return quim ? sayingOf(state, MARKET, quim) : undefined;
};

describe('what people say after a decision (answer 610 A)', () => {
  it('keeps the usual line until the group decides, then the line of its answer', () => {
    const before = withLines();
    expect(says(before)).toBe('Seu, seu. Aquí el temps passa sol.');
    expect(says(withLines('balance'))).toBe(spared.says);
    expect(says(withLines('order'))).toBe(killed.says);
    expect(says(withLines('rupture'))).toBe('Seu, seu. Aquí el temps passa sol.');
    expect(isGameState(withLines('order'))).toBe(true);
  });

  it('refuses empty lines and too many of them', () => {
    const quim = personOn(withLines(), MARKET, QUIM);
    if (!quim) {
      throw new Error('no innkeeper');
    }
    expect(personFits({ ...quim, later: [{ ...spared, says: ' ' }] })).toBe(false);
    expect(personFits({ ...quim, later: Array(MOST_LATER_LINES + 1).fill(spared) })).toBe(false);
  });

  it('survive a copy of the map as text', () => {
    const state = withLines();
    const market = state.maps[MARKET];
    const text = market ? readMapText(mapToText(market)) : null;
    const copied = text && typeof text !== 'string' ? mapFromText(MARKET, text) : null;
    const quim = copied?.people.find(
      (person) => person.name === personOn(state, MARKET, QUIM)?.name,
    );
    expect(quim?.later).toEqual([spared, killed]);
  });

  it('ask the master to read a later line even when the person has no usual one', () => {
    const state = withLines('order');
    const quim = personOn(state, MARKET, QUIM);
    if (!quim) {
      throw new Error('no innkeeper');
    }
    const exploring = play(
      { ...state, playMode: 'role' },
      { type: 'savePerson', map: MARKET, person: { ...quim, says: undefined } },
      {
        type: 'startFight',
        map: MARKET,
        characters: Object.keys(state.characters),
        monsters: [],
        exploring: true,
      },
    );
    const fight = exploring.fight;
    const beside = fight && {
      ...fight,
      fighters: fight.fighters.map((each, index) =>
        index === 0 ? { ...each, tile: { x: quim.tile.x + 1, y: quim.tile.y } } : each,
      ),
    };
    const talked = play(
      { ...exploring, fight: beside },
      { type: 'talkTo', map: MARKET, person: QUIM },
    );
    expect(promptsOf(talked).some((each) => each.kind === 'says')).toBe(true);
  });
});
