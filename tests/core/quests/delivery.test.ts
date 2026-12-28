import { describe, expect, it } from 'vitest';
import { deliverable, questStatus } from '../../../src/core/quests/quests.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const RICHES = 'quest_mine_riches';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function readyInMarket(): GameState {
  const master = play(
    { ...startedCampaign(), profile: 'master' },
    { type: 'acceptQuest', quest: RICHES },
    ...['entrance', 'foreman', 'report'].map(
      (step): Action => ({ type: 'tickQuestStep', quest: RICHES, step, done: true }),
    ),
    {
      type: 'startFight',
      map: 'map_riudarenes_market',
      characters: Object.keys(startedCampaign().characters),
      monsters: [],
      exploring: true,
    },
  );
  return { ...master, profile: 'player', playMode: 'videogame' };
}

function standingAt(state: GameState, x: number, y: number): GameState {
  const fight = state.fight;
  if (!fight) {
    throw new Error('no exploration');
  }
  return {
    ...state,
    fight: {
      ...fight,
      fighters: fight.fighters.map((each, index) =>
        index === 0 ? { ...each, tile: { x, y } } : each,
      ),
    },
  };
}

describe('handing in a quest in the videogame (Mechanics 4.10)', () => {
  it('lets the player hand in a quest with every step done, beside its giver', () => {
    const near = standingAt(readyInMarket(), 24, 31);
    const quest = near.quests[RICHES];
    expect(quest && deliverable(near, quest)).toBe(true);
    const done = play(near, { type: 'completeQuest', quest: RICHES });
    expect(questStatus(done, RICHES)).toBe('done');
  });

  it('waits until the party stands beside the giver, and never in a game with a master', () => {
    const far = standingAt(readyInMarket(), 2, 2);
    expect(play(far, { type: 'completeQuest', quest: RICHES })).toBe(far);
    const near = standingAt(readyInMarket(), 24, 31);
    const role = { ...near, playMode: 'role' as const };
    expect(play(role, { type: 'completeQuest', quest: RICHES })).toBe(role);
  });
});

describe('where quests lead on the world map (Mechanics 4.10)', () => {
  it('marks the place of the next step of every quest in progress', async () => {
    const { placeQuestMark, questTargets } = await import('../../../src/core/quests/quests.ts');
    const state = play(
      { ...startedCampaign(), profile: 'master' },
      { type: 'acceptQuest', quest: 'quest_old_bridge' },
    );
    expect([...questTargets(state)]).toEqual(['place_old_bridge']);
    const mine = state.places.place_old_mine?.maps ?? [];
    expect(placeQuestMark(state, mine)).toBeNull();
    const found = play(
      state,
      { type: 'acceptQuest', quest: 'quest_lost_miner' },
      { type: 'completeQuest', quest: 'quest_lost_miner' },
    );
    expect(placeQuestMark(found, mine)).toBe('side');
  });
});
