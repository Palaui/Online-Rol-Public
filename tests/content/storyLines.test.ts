import { describe, expect, it } from 'vitest';
import { personOn } from '../../src/core/map/people.ts';
import { sayingOf } from '../../src/core/quests/quests.ts';
import { ticked } from '../../src/core/quests/steps.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { startedCampaign } from './startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const base = (): GameState => ({ ...startedCampaign(), profile: 'master', playMode: 'videogame' });
const says = (state: GameState, map: string, id: string) => {
  const person = personOn(state, map, id);
  return person ? sayingOf(state, map, person) : undefined;
};

describe('people keep up with the story (chapter 1 playtest)', () => {
  it('Rosa thanks the party once Jaume is home', () => {
    const before = base();
    const done = play(
      before,
      { type: 'acceptQuest', quest: 'quest_lost_miner' },
      {
        type: 'completeQuest',
        quest: 'quest_lost_miner',
      },
    );
    expect(says(before, 'map_riudarenes_market', 'person_rosa')).not.toMatch(/ja és a casa/);
    expect(says(done, 'map_riudarenes_market', 'person_rosa')).toMatch(/ja és a casa/);
  });

  it('Fra Simó answers the letter only while giving it is the step to do', () => {
    const accepted = play(base(), { type: 'acceptQuest', quest: 'quest_letter' });
    expect(says(accepted, 'map_hermitage', 'person_1')).not.toMatch(/carta/);
    const there = play(accepted, { type: 'placeParty', place: 'place_hermitage' });
    expect(says(there, 'map_hermitage', 'person_1')).toMatch(/carta de mossèn Andreu/);
    const given = {
      ...there,
      questSteps: { ...there.questSteps, quest_letter: ['hermitage', 'letter'] },
    };
    expect(says(given, 'map_hermitage', 'person_1')).not.toMatch(/carta/);
  });

  it('Ferran no longer offers the deal once the party has chosen', () => {
    const state = base();
    const decision = state.decisions.decision_ferran_deal;
    if (!decision) {
      throw new Error('no decision');
    }
    const decided = {
      ...state,
      decisions: {
        ...state.decisions,
        decision_ferran_deal: { ...decision, status: 'closed' as const, chosen: 'deal' },
      },
    };
    expect(says(state, 'map_old_mine', 'person_1')).toMatch(/tracte:/);
    expect(says(decided, 'map_old_mine', 'person_1')).toMatch(/Tracte fet/);
  });

  it('reaching the Vena Blava by the road counts as going down the well', () => {
    const state = play(
      base(),
      { type: 'acceptQuest', quest: 'quest_weavers_door' },
      { type: 'placeParty', place: 'place_blue_vein' },
    );
    expect(ticked(state, 'quest_weavers_door')).toContain('well');
  });
});

describe('Tomàs moves on (four-player playtest)', () => {
  it('stops telling of the meadow goats once they are gone, and thanks for the spring', () => {
    const meadow = play(
      base(),
      { type: 'acceptQuest', quest: 'quest_goat_meadow' },
      {
        type: 'completeQuest',
        quest: 'quest_goat_meadow',
      },
    );
    expect(says(meadow, 'map_riudarenes_market', 'person_shepherd')).toMatch(
      /Al prat ja hi ha pau/,
    );
    const spring = play(
      meadow,
      { type: 'acceptQuest', quest: 'quest_black_spring' },
      {
        type: 'completeQuest',
        quest: 'quest_black_spring',
      },
    );
    expect(says(spring, 'map_riudarenes_market', 'person_shepherd')).toMatch(/torna a rajar/);
  });
});
