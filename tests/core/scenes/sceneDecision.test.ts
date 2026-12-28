import { describe, expect, it } from 'vitest';
import { JOINED_REPUTATION, joinedGroup } from '../../../src/core/decisions/decisions.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import { runningStep, type Scene, sceneFits } from '../../../src/core/scenes/scenes.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const council: Scene = {
  id: 'scene_test_council',
  place: 'place_old_bridge',
  start: 'argue',
  repeatable: false,
  vendors: [],
  steps: [
    { id: 'argue', text: 'Els tres grups es barallen.', next: 'choose' },
    {
      id: 'choose',
      text: 'Amb qui aneu?',
      next: null,
      decision: {
        id: 'decision_test_group',
        question: 'Amb qui sortiu de la vall?',
        status: 'draft',
        votes: {},
        options: [
          { id: 'order', text: 'L’Ordre', effects: { joins: 'order' } },
          { id: 'balance', text: 'L’Equilibri', effects: { joins: 'balance' } },
          { id: 'rupture', text: 'Els Rupturistes', effects: { joins: 'rupture' } },
        ],
      },
      branches: [{ decision: 'decision_test_group', option: 'rupture', next: 'rupture' }],
    },
    { id: 'rupture', text: 'En Ferran somriu.', next: null },
  ],
};

const master = (): GameState => ({ ...startedCampaign(), profile: 'master' });

function atChoice(state: GameState): GameState {
  return play(
    state,
    { type: 'saveScene', scene: council },
    { type: 'startScene', scene: council.id },
    { type: 'sceneNext' },
  );
}

describe('a decision inside a scene (answer 904 A)', () => {
  it('opens when the scene reaches it and holds the scene until it is closed', () => {
    const asked = atChoice(master());
    expect(runningStep(asked)?.id).toBe('choose');
    expect(asked.decisions.decision_test_group?.status).toBe('open');
    expect(runningStep(play(asked, { type: 'sceneNext' }))?.id).toBe('choose');
    const closed = play(asked, {
      type: 'closeDecision',
      decision: 'decision_test_group',
      option: 'rupture',
    });
    expect(runningStep(play(closed, { type: 'sceneNext' }))?.id).toBe('rupture');
    expect(isGameState(closed)).toBe(true);
  });

  it('refuses a scene whose decision takes the id of another one', () => {
    const state = master();
    const clash = council.steps.map((step) =>
      step.decision
        ? {
            ...step,
            decision: { ...step.decision, id: 'decision_engolidor_end' },
            branches: [],
          }
        : step,
    );
    expect(sceneFits(state, council)).toBe(true);
    expect(sceneFits(state, { ...council, steps: clash })).toBe(false);
  });
});

describe('joining a group (answer 905 A)', () => {
  it('sets the chosen group to +30 and the other two to −30, whatever came before', () => {
    const before = {
      ...master(),
      reputation: { order: 55, balance: -12, rupture: 3, vein: 20 },
    };
    const joined = play(atChoice(before), {
      type: 'closeDecision',
      decision: 'decision_test_group',
      option: 'balance',
    });
    expect(joined.reputation).toEqual({
      order: -JOINED_REPUTATION,
      balance: JOINED_REPUTATION,
      rupture: -JOINED_REPUTATION,
      vein: 20,
    });
    expect(joinedGroup(joined)).toBe('balance');
    expect(joinedGroup(master())).toBeNull();
  });
});
