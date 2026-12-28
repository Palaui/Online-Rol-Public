import { describe, expect, it } from 'vitest';
import { scenarioOf, scenarioStart } from '../../../src/content/fightScenarios.ts';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { currentFighter, type Fight } from '../../../src/core/fight/fight.ts';
import { actionShapeFits } from '../../../src/core/online/actionShape.ts';
import {
  ANNOUNCE_MILLISECONDS,
  machineActions,
  machineSteps,
  walkMilliseconds,
} from '../../../src/core/online/machine.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const WORDS = {
  initiative: '',
  loot: '',
  bareHands: 'Mans nues',
  attack: () => '',
};

function onFoeTurn(): GameState {
  const scenario = scenarioOf('fight_arena_2');
  const started = scenario && scenarioStart(sampleCampaign(), scenario, 'start');
  const fight = started?.fight;
  if (!started || !fight) {
    throw new Error('no fight');
  }
  const foe = fight.fighters.find((each) => each.side === 'foes');
  const party = fight.fighters.filter((each) => each.side === 'party');
  const [hero] = party;
  if (!foe || !hero) {
    throw new Error('no fighters');
  }
  const ordered: Fight = {
    ...fight,
    turn: 0,
    order: [foe.id, ...fight.fighters.filter((each) => each !== foe).map((each) => each.id)],
    fighters: fight.fighters.map((each) =>
      each.id === foe.id ? { ...each, tile: { x: hero.tile.x + 1, y: hero.tile.y } } : each,
    ),
  };
  return { ...started, fight: ordered };
}

describe('a foe says what it attacks with before the dice (Season 26, answer 825 A)', () => {
  it('keeps the announcement for the fighter whose turn it is, until it attacks or ends', () => {
    const state = onFoeTurn();
    const foe = state.fight && currentFighter(state.fight);
    const announced = reduce(state, {
      type: 'announceAttack',
      fighter: foe?.id ?? '',
      skillName: 'Mossegada',
      target: { x: 1, y: 1 },
    });
    expect(announced.fight?.announced).toEqual({
      fighter: foe?.id,
      skillName: 'Mossegada',
      target: { x: 1, y: 1 },
    });
    expect(reduce(announced, { type: 'endTurn' }).fight?.announced).toBeUndefined();
    const other = state.fight?.fighters.find((each) => each.id !== foe?.id);
    expect(
      reduce(state, {
        type: 'announceAttack',
        fighter: other?.id ?? '',
        skillName: 'Mossegada',
        target: { x: 1, y: 1 },
      }).fight?.announced,
    ).toBeUndefined();
  });

  it('is what the machine does right before rolling, in a step of its own with a pause', () => {
    const state = onFoeTurn();
    const actions = machineActions({ ...state, playMode: 'videogame' }, () => 0.5, 0, WORDS);
    expect(actions.every(actionShapeFits)).toBe(true);
    const at = actions.findIndex((each) => each.type === 'announceAttack');
    expect(at).toBeGreaterThanOrEqual(0);
    expect(actions[at + 1]?.type).toBe('attack');
    const steps = machineSteps(actions, state);
    const announcing = steps.find((step) => step.at(-1)?.type === 'announceAttack');
    expect(announcing).toBeDefined();
    expect(walkMilliseconds(state, announcing ?? [])).toBeGreaterThanOrEqual(ANNOUNCE_MILLISECONDS);
    const attacked = actions.reduce(reduce, { ...state, playMode: 'videogame' as const });
    expect(attacked.fight?.announced).toBeUndefined();
  });
});
