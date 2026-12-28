import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const owners = (state: GameState, look: string) =>
  Object.values(state.characters).filter((each) => each.owned?.includes(look)).length;

describe('looks earned as rewards (Content 4)', () => {
  it('go to the whole party when a place is completed, once, with a line in the log', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    const done = reduce(state, {
      type: 'markPlaceCompleted',
      place: 'place_black_spring',
      completed: true,
    });
    expect(owners(done, 'look_frame_flames')).toBe(Object.keys(state.characters).length);
    expect(done.log.at(-1)).toMatchObject({ kind: 'look_earned' });
    const again = reduce(
      reduce(done, { type: 'markPlaceCompleted', place: 'place_black_spring', completed: false }),
      { type: 'markPlaceCompleted', place: 'place_black_spring', completed: true },
    );
    expect(again.characters.character_nil?.owned).toEqual(['look_frame_flames']);
  });

  it('go to the whole party for beating a boss, but not for running away', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_forest_clearing',
      characters: Object.keys(state.characters),
      monsters: [{ template: 'monster_old_buck', count: 1 }],
    });
    const fight = started.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const end = { type: 'endFight', pieces: [], rolls: [] } as const;
    expect(owners(reduce(started, end), 'look_horns')).toBe(0);
    const beaten: GameState = {
      ...started,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.side === 'foes' ? { ...each, wounds: 999 } : each,
        ),
      },
    };
    expect(owners(reduce(beaten, end), 'look_horns')).toBe(Object.keys(state.characters).length);
    expect(reduce(beaten, end).progress.beaten).toEqual(['monster_old_buck']);
    expect(reduce(started, end).progress.beaten).toEqual([]);
  });

  it('needs the fight to be ended: a new game after a win gives nothing', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_forest_clearing',
      characters: Object.keys(state.characters),
      monsters: [{ template: 'monster_old_buck', count: 1 }],
    });
    const fight = started.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const beaten: GameState = {
      ...started,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.side === 'foes' ? { ...each, wounds: 999 } : each,
        ),
      },
    };
    const fresh = reduce(beaten, { type: 'startNewGame', fresh: sampleCampaign(), mode: 'role' });
    expect(owners(fresh, 'look_horns')).toBe(0);
  });

  it('does not tell the group it earned a look the master just gave', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    const given = reduce(state, {
      type: 'grantLook',
      character: 'character_lluc',
      look: 'look_horns',
      owned: true,
    });
    expect(given.log.some((entry) => entry.kind === 'look_earned')).toBe(false);
  });
});
