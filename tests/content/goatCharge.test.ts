import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../src/content/sampleCampaign.ts';
import { fighterHealth } from '../../src/core/fight/fight.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { startedCampaign } from './startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function meadow(): GameState {
  return play(startedCampaign(), {
    type: 'startFight',
    map: 'map_goat_meadow',
    characters: [SAMPLE_CHARACTER],
    monsters: [],
  });
}

function fail(): never {
  throw new Error('missing');
}

describe('the goats’ charge (Content 3.2)', () => {
  it('hits whoever stands where a goat faces even on a low roll, and hard', () => {
    const start = meadow();
    const fight = start.fight ?? fail();
    const hero = fight.fighters.find((each) => each.side === 'party') ?? fail();
    const goat = fight.fighters.find((each) => each.tile.x === 15 && each.tile.y === 7) ?? fail();
    const before = play(
      start,
      { type: 'moveFighter', fighter: hero.id, to: { x: 12, y: 7 }, free: true },
      {
        type: 'rollInitiative',
        faces: Object.fromEntries(
          fight.fighters.map((each) => [each.id, each.id === goat.id ? 20 : 1]),
        ),
        at: 1,
        reason: '',
      },
    );
    const after = play(before, {
      type: 'attack',
      fighter: goat.id,
      choice: { kind: 'monster', skill: 0 },
      target: { x: 12, y: 7 },
      face: 8,
      at: 2,
      reason: '',
    });
    const struck = (state: GameState) =>
      fighterHealth(state, state.fight?.fighters.find((each) => each.id === hero.id) ?? fail())
        .current;
    expect(struck(before) - struck(after)).toBe(6);
  });
});
