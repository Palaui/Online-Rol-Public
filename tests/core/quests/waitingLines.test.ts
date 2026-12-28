import { describe, expect, it } from 'vitest';
import { isWaiting, sayingOf } from '../../../src/core/quests/quests.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MARKET = 'map_riudarenes_market';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const done = (quest: string): Action[] => [
  { type: 'acceptQuest', quest },
  { type: 'completeQuest', quest },
];
const lineOf = (state: GameState, person: string) => {
  const someone = state.maps[MARKET]?.people.find((each) => each.id === person);
  if (!someone) {
    throw new Error('nobody');
  }
  return { saying: sayingOf(state, MARKET, someone), someone };
};

describe('what people say before their quest opens (Content)', () => {
  it('has the givers of locked quests talk about their trouble without asking', () => {
    const fresh = { ...startedCampaign(), profile: 'player' as const };
    const pere = lineOf(fresh, 'person_carter');
    expect(isWaiting(fresh, MARKET, 'person_carter')).toBe(true);
    expect(pere.saying).toBe(pere.someone.waits);
    const tomas = lineOf(fresh, 'person_shepherd');
    expect(tomas.saying).toBe(tomas.someone.says);
    expect(isWaiting(fresh, MARKET, 'person_1')).toBe(false);
  });

  it('asks once the quest opens, and waits again between two of the same person', () => {
    const master = { ...startedCampaign(), profile: 'master' as const };
    const meadow = play(master, ...done('quest_goat_meadow'));
    expect(isWaiting(meadow, MARKET, 'person_carter')).toBe(false);
    expect(isWaiting(meadow, MARKET, 'person_shepherd')).toBe(true);
    const bridge = play(meadow, ...done('quest_old_bridge'));
    expect(isWaiting(bridge, MARKET, 'person_shepherd')).toBe(false);
    expect(isWaiting(bridge, MARKET, 'person_carter')).toBe(false);
  });

  it('gives every market person with a locked quest a line of their own', () => {
    const fresh = startedCampaign();
    const waiting = (fresh.maps[MARKET]?.people ?? []).filter((each) =>
      isWaiting(fresh, MARKET, each.id),
    );
    expect(waiting.length).toBeGreaterThan(0);
    expect(waiting.every((each) => (each.waits ?? '').length > 0)).toBe(true);
  });
});
