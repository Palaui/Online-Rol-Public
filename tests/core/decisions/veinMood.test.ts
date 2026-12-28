import { describe, expect, it } from 'vitest';
import { withNewContent } from '../../../src/content/newContent.ts';
import { veinMood } from '../../../src/core/decisions/decisions.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const master = (): GameState => ({ ...startedCampaign(), profile: 'master' });

function decided(decision: string, option: string): GameState {
  return reduce(reduce(master(), { type: 'openDecision', decision }), {
    type: 'closeDecision',
    decision,
    option,
  });
}

describe('the valley’s vein after the Engolidor (answer 624)', () => {
  it('follows the group’s choice: finished, spared or freed with the Rupturistes', () => {
    expect(veinMood(master())).toBeNull();
    expect(veinMood(decided('decision_engolidor_end', 'finish'))).toBe('overloaded');
    expect(veinMood(decided('decision_engolidor_end', 'spare'))).toBe('healing');
    expect(veinMood(decided('decision_engolidor_side', 'rupture'))).toBe('weak');
    expect(isGameState(decided('decision_engolidor_end', 'spare'))).toBe(true);
  });

  it('reaches campaigns saved before, whose decisions had no mood yet', () => {
    const state = master();
    const old = Object.fromEntries(
      Object.entries(state.decisions).map(([id, decision]) => [
        id,
        {
          ...decision,
          options: decision.options.map((option) => {
            const { effects, ...plain } = option;
            const { veinMood: _, ...rest } = effects ?? {};
            return Object.keys(rest).length > 0 ? { ...plain, effects: rest } : plain;
          }),
        },
      ]),
    );
    const upgraded = withNewContent({ ...state, decisions: old });
    const spare = upgraded.decisions.decision_engolidor_end?.options.find(
      (option) => option.id === 'spare',
    );
    expect(spare?.effects?.veinMood).toBe('healing');
  });

  it('refuses a decision with an unknown mood, which would break the save', () => {
    const state = master();
    const decision = state.decisions.decision_engolidor_end;
    if (!decision) {
      throw new Error('no decision');
    }
    const broken = {
      ...decision,
      options: decision.options.map((option) => ({
        ...option,
        effects: { veinMood: 'boiling' as 'weak' },
      })),
    };
    expect(reduce(state, { type: 'saveDecision', decision: broken })).toBe(state);
  });
});
