import { describe, expect, it } from 'vitest';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import { sayingOf } from '../../../src/core/quests/quests.ts';
import { ticked } from '../../../src/core/quests/steps.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MINER = 'quest_lost_miner';
const LETTER = 'quest_letter';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const ownPrompts = (state: GameState) =>
  promptsOf(state).filter((each) => each.kind !== 'guide' && each.kind !== 'table');
const talkToRosa: Action = { type: 'talkTo', map: 'map_riudarenes_market', person: 'person_rosa' };

function inMarket(mode: GameState['playMode'], done: readonly string[]): GameState {
  const state = play(
    { ...startedCampaign(), profile: 'master' },
    { type: 'acceptQuest', quest: MINER },
    {
      type: 'startFight',
      map: 'map_riudarenes_market',
      characters: Object.keys(startedCampaign().characters),
      monsters: [],
      exploring: true,
    },
  );
  const fight = state.fight;
  if (!fight) {
    throw new Error('no exploration');
  }
  return {
    ...state,
    playMode: mode,
    profile: mode === 'videogame' ? 'player' : 'master',
    questSteps: { ...state.questSteps, [MINER]: done },
    fight: {
      ...fight,
      fighters: fight.fighters.map((each, index) =>
        index === 0 ? { ...each, tile: { x: 5, y: 7 } } : each,
      ),
    },
  };
}

describe('steps done by talking or arriving (Mechanics 4.10)', () => {
  it('tick in the videogame when the party talks to the person, once the steps before are done', () => {
    const early = play(inMarket('videogame', []), talkToRosa);
    expect(ticked(early, MINER)).toEqual([]);
    expect(early.journey.talked).toEqual(['map_riudarenes_market/person_rosa']);
    expect(ownPrompts(early)).toEqual([]);
    const late = play(inMarket('videogame', ['mouth', 'upper', 'jaume']), talkToRosa);
    expect(ticked(late, MINER)).toContain('rosa');
  });

  it('ask the master instead in a game with a master, who marks it or leaves it', () => {
    const asked = play(inMarket('role', ['mouth', 'upper', 'jaume']), talkToRosa);
    expect(ticked(asked, MINER)).not.toContain('rosa');
    const prompt = promptsOf(asked).find((each) => each.kind === 'step');
    expect(prompt).toMatchObject({ kind: 'step', quest: MINER, step: 'rosa' });
    expect(promptsOf(asked).find((each) => each.kind === 'says')).toMatchObject({
      map: 'map_riudarenes_market',
      person: 'person_rosa',
    });
    const marked = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    expect(ticked(marked, MINER)).toContain('rosa');
    expect(ownPrompts(marked).map((each) => each.kind)).toEqual(['says']);
    const left = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: false });
    expect(ticked(left, MINER)).not.toContain('rosa');
    expect(ownPrompts(left).map((each) => each.kind)).toEqual(['says']);
  });

  it('keep the line the person said when the master marks the step (table playtest)', () => {
    const market = inMarket('role', []);
    const fight = market.fight;
    if (!fight) {
      throw new Error('no exploration');
    }
    const ready = play(
      {
        ...market,
        questSteps: { ...market.questSteps, quest_goat_meadow: ['goats'] },
        fight: {
          ...fight,
          fighters: fight.fighters.map((each, index) =>
            index === 0 ? { ...each, tile: { x: 7, y: 13 } } : each,
          ),
        },
      },
      { type: 'acceptQuest', quest: 'quest_goat_meadow' },
    );
    const asked = play(ready, {
      type: 'talkTo',
      map: 'map_riudarenes_market',
      person: 'person_shepherd',
    });
    const tomas = asked.maps.map_riudarenes_market?.people.find(
      (each) => each.id === 'person_shepherd',
    );
    if (!tomas) {
      throw new Error('no Tomàs');
    }
    const heard = sayingOf(asked, 'map_riudarenes_market', tomas);
    const step = promptsOf(asked).find((each) => each.kind === 'step');
    const marked = play(asked, { type: 'answerPrompt', prompt: step?.id ?? '', accept: true });
    expect(heard).not.toBe(sayingOf(marked, 'map_riudarenes_market', tomas));
    expect(promptsOf(marked).find((each) => each.kind === 'says')).toMatchObject({ line: heard });
  });

  it('need someone of the party beside the person', () => {
    const state = inMarket('videogame', ['mouth', 'upper', 'jaume']);
    const fight = state.fight;
    const far = fight && {
      ...state,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) => ({ ...each, tile: { x: 1, y: 1 } })),
      },
    };
    expect(far && play(far, talkToRosa)).toBe(far);
  });

  it('tick on arriving at a place, in order', () => {
    const base = play(
      { ...startedCampaign(), profile: 'master' },
      { type: 'acceptQuest', quest: LETTER },
    );
    const videogame = { ...base, playMode: 'videogame' as const };
    const there = play(videogame, { type: 'placeParty', place: 'place_hermitage' });
    expect(ticked(there, LETTER)).toEqual(['hermitage']);
    const back = play(there, { type: 'placeParty', place: 'place_riudarenes' });
    expect(ticked(back, LETTER)).toEqual(['hermitage']);
  });
});

describe('people who tell where places are (answer 352 A)', () => {
  it('find the places a person reveals when the party talks to them', () => {
    const state = inMarket('videogame', []);
    const hidden = Object.values(state.places).find((place) => !place.discovered);
    if (!hidden) {
      throw new Error('every place is known');
    }
    const market = state.maps.map_riudarenes_market;
    const telling: GameState = {
      ...state,
      maps: {
        ...state.maps,
        map_riudarenes_market: {
          ...(market as NonNullable<typeof market>),
          people: (market?.people ?? []).map((person) =>
            person.id === 'person_rosa' ? { ...person, reveals: [hidden.id] } : person,
          ),
        },
      },
    };
    expect(play(telling, talkToRosa).places[hidden.id]?.discovered).toBe(true);
  });
});
