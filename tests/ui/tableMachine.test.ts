import { describe, expect, it } from 'vitest';
import { createBrush } from '../../src/core/map/brush.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { tableStepDue } from '../../src/ui/tableMachine.ts';
import { startedCampaign } from '../content/startingParty.ts';

function fighting(mode: GameState['playMode']): GameState {
  const base: GameState = { ...startedCampaign(), profile: 'master', playMode: mode };
  return reduce(base, {
    type: 'startFight',
    map: 'map_goat_meadow',
    characters: Object.keys(base.characters),
    monsters: [],
  });
}

describe('the table plays the foes, rolls initiative and loot by itself (answer 873 A)', () => {
  it('rolls initiative for the master at a table', () => {
    expect(tableStepDue(fighting('role'))).toBe('initiative');
    expect(tableStepDue({ ...fighting('role'), profile: 'player' })).toBeNull();
    expect(tableStepDue(fighting('videogame'))).toBeNull();
  });

  it('ends a decided fight with its loot', () => {
    const state = fighting('role');
    const fight = state.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const won = {
      ...state,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.side === 'foes' ? { ...each, wounds: 999 } : each,
        ),
      },
    };
    expect(tableStepDue(won)).toBe('close');
  });

  it('plays the foes unless the master stops them', () => {
    expect(createBrush().get().autoFoes).toBe(true);
  });
});
