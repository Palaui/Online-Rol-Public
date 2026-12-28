import { describe, expect, it } from 'vitest';
import { withNewContent } from '../../../src/content/newContent.ts';
import { withExplored } from '../../../src/core/map/fog.ts';
import { questMark, questReady } from '../../../src/core/quests/quests.ts';
import { allStepsDone, stepDone, stepsDone } from '../../../src/core/quests/steps.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { withBeaten } from '../../../src/core/world/progress.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const FIRST = 'quest_black_spring';
const MARKET = 'map_riudarenes_market';

function seenAt(state: GameState, map: string, x: number, y: number): GameState {
  const battle = state.maps[map];
  if (!battle) {
    throw new Error(`no ${map}`);
  }
  const seen = withExplored(battle, new Set([y * battle.width + x]));
  return { ...state, maps: { ...state.maps, [map]: seen } };
}

describe('quest steps (Mechanics 4.10)', () => {
  it('ships steps that point at real tiles and monsters', () => {
    const state = startedCampaign();
    for (const quest of Object.values(state.quests)) {
      expect(quest.steps.length).toBeGreaterThan(0);
      for (const step of quest.steps) {
        if (step.check?.kind === 'seen') {
          const map = state.maps[step.check.map];
          expect(map && step.check.tile.x < map.width && step.check.tile.y < map.height).toBe(true);
        }
        if (step.check?.kind === 'beaten') {
          expect(step.check.template in state.monsters).toBe(true);
        }
      }
    }
  });

  it('ticks a step on its own when the party sees the room or beats the monster', () => {
    const state = play(startedCampaign(), { type: 'acceptQuest', quest: FIRST });
    const quest = state.quests[FIRST];
    if (!quest) {
      throw new Error('no quest');
    }
    expect(stepsDone(state, quest)).toBe(0);
    const [mouth, , oldBuck] = quest.steps;
    const seen = seenAt(state, 'map_black_spring', 12, 5);
    expect(mouth && stepDone(seen, quest, mouth)).toBe(true);
    const beaten = withBeaten(state, ['monster_old_buck']);
    expect(oldBuck && stepDone(beaten, quest, oldBuck)).toBe(true);
  });

  it('lets only the master tick or untick a step by hand', () => {
    const tick: Action = { type: 'tickQuestStep', quest: FIRST, step: 'passage', done: true };
    const asPlayer = { ...startedCampaign(), profile: 'player' as const };
    expect(play(asPlayer, tick)).toBe(asPlayer);
    const ticked = play(startedCampaign(), tick);
    expect(ticked.questSteps[FIRST]).toEqual(['passage']);
    const unticked = play(ticked, { ...tick, done: false } as Action);
    expect(unticked.questSteps[FIRST]).toEqual([]);
    expect(restoreState(serializeState(ticked))).toEqual(ticked);
  });

  it('is ready once every step is done, with a mark on the giver and lines in the log', () => {
    let state = play(
      startedCampaign(),
      { type: 'acceptQuest', quest: 'quest_goat_meadow' },
      { type: 'completeQuest', quest: 'quest_goat_meadow' },
      { type: 'acceptQuest', quest: FIRST },
    );
    state = seenAt(seenAt(state, 'map_black_spring', 12, 5), 'map_black_spring', 25, 17);
    state = withBeaten(state, ['monster_old_buck']);
    const quest = state.quests[FIRST];
    if (!quest) {
      throw new Error('no quest');
    }
    expect(allStepsDone(state, quest)).toBe(false);
    expect(questMark(state, MARKET, 'person_shepherd')).toBe('active');
    const ready = play(state, { type: 'tickQuestStep', quest: FIRST, step: 'passage', done: true });
    expect(questReady(ready, quest)).toBe(true);
    expect(questMark(ready, MARKET, 'person_shepherd')).toBe('ready');
    expect(ready.log.slice(-2).map((entry) => entry.kind)).toEqual(['quest_step', 'quest_ready']);
  });

  it('says the reward is ready, not to go back, when the last step was talking to the giver (four-player playtest)', () => {
    const state = play(
      startedCampaign(),
      { type: 'acceptQuest', quest: 'quest_goat_meadow' },
      { type: 'tickQuestStep', quest: 'quest_goat_meadow', step: 'goats', done: true },
    );
    const ready = play(state, {
      type: 'tickQuestStep',
      quest: 'quest_goat_meadow',
      step: 'tomas',
      done: true,
    });
    expect(ready.log.at(-1)?.kind).toBe('quest_ready_here');
  });

  it('brings the sample steps to quests saved before them', () => {
    const state = startedCampaign();
    const bare = {
      ...state,
      quests: Object.fromEntries(
        Object.entries(state.quests).map(([id, { steps: _, ...quest }]) => [id, quest]),
      ),
    };
    const { questSteps: __, ...older } = bare;
    const restored = restoreState(JSON.stringify({ version: 55, state: older }));
    expect(restored?.quests[FIRST]?.steps).toEqual([]);
    expect(restored && withNewContent(restored).quests[FIRST]?.steps).toHaveLength(4);
  });
});
