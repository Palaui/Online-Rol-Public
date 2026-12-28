import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  knownFactions,
  standingOf,
  withReputationShift,
} from '../../../src/core/reputation/reputation.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });
const FIRST = 'quest_black_spring';

describe('reputation with the groups (Mechanics 4.11)', () => {
  it('names the points with seven words from enemy to ally', () => {
    expect(
      [-100, -60, -59, -30, -29, -10, -9, 0, 9, 10, 29, 30, 59, 60, 100].map(standingOf),
    ).toEqual([
      'enemy',
      'enemy',
      'hostile',
      'hostile',
      'wary',
      'wary',
      'neutral',
      'neutral',
      'neutral',
      'friendly',
      'friendly',
      'friend',
      'friend',
      'ally',
      'ally',
    ]);
  });

  it('shows a group to the party only once its reputation first changes, and keeps it in −100…+100', () => {
    const state = master();
    expect(knownFactions(state)).toEqual([]);
    const shifted = play(state, { type: 'shiftReputation', faction: 'vein', amount: 10 });
    expect(knownFactions(shifted)).toEqual(['vein']);
    expect(withReputationShift(shifted, { vein: 500 }).reputation.vein).toBe(100);
    expect(withReputationShift(shifted, { vein: -500 }).reputation.vein).toBe(-100);
    expect(shifted.log.at(-1)).toMatchObject({
      kind: 'faction_met',
      params: { faction: 'vein', standing: 'friendly', points: 10 },
    });
    const lower = play(shifted, { type: 'shiftReputation', faction: 'vein', amount: -25 });
    expect(lower.log.at(-1)).toMatchObject({
      kind: 'reputation',
      params: { faction: 'vein', amount: '-25', standing: 'wary', points: -15 },
    });
  });

  it('lets only the master move or hide a group', () => {
    const asPlayer = { ...master(), profile: 'player' as const };
    expect(play(asPlayer, { type: 'shiftReputation', faction: 'order', amount: 5 })).toBe(asPlayer);
    const set = play(master(), { type: 'setReputation', faction: 'order', points: 42 });
    expect(set.reputation.order).toBe(42);
    expect(play(set, { type: 'setReputation', faction: 'order', points: null }).reputation).toEqual(
      {},
    );
  });

  it('moves reputation when a quest that carries it is completed', () => {
    const state = master();
    const quest = state.quests[FIRST];
    if (!quest) {
      throw new Error('no quest');
    }
    const done = play(
      state,
      { type: 'saveQuest', quest: { ...quest, reputation: { balance: 10, order: -5 } } },
      { type: 'completeQuest', quest: FIRST },
    );
    expect(done.reputation).toEqual({ balance: 10, order: -5 });
    expect(
      play(state, {
        type: 'saveQuest',
        quest: { ...quest, name: 'Massa', reputation: { balance: 90 } },
      }).quests[FIRST]?.name,
    ).toBe(quest.name);
  });

  it('keeps reputation in the save and gives older saves none', () => {
    const state = withReputationShift(master(), { rupture: -20 });
    expect(restoreState(serializeState(state))?.reputation).toEqual({ rupture: -20 });
    const { reputation: _, ...older } = master();
    expect(restoreState(JSON.stringify({ version: 56, state: older }))?.reputation).toEqual({});
  });
});
