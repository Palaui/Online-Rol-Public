import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { tileInfo } from '../../src/ui/tileInfo.ts';

const GOAT = { x: 15, y: 7 };

function meadow(profile: 'player' | 'master'): GameState {
  return reduce(
    { ...sampleCampaign(), profile },
    {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    },
  );
}

function infoAt(state: GameState, tile: { x: number; y: number }) {
  const fight = state.fight;
  if (!fight) {
    throw new Error('no fight');
  }
  return tileInfo(state, fight, tile);
}

describe('touching something on the map (Screens 7.2e)', () => {
  it('says a foe is still to be discovered until it is beaten or revealed', () => {
    const state = reduce(meadow('master'), { type: 'setProfile', profile: 'player' });
    expect(infoAt(state, GOAT)?.title).toBe('Per descobrir');
    expect(infoAt(state, GOAT)?.lines[0]).toMatch(/^💤 Quiet/);
    const beaten = {
      ...state,
      progress: { ...state.progress, beaten: ['monster_wild_goat'] },
    };
    expect(infoAt(beaten, GOAT)?.title).toContain('Cabra');
    expect(infoAt(beaten, GOAT)?.lines.join(' ')).toContain('Banyada');
  });

  it('shows the master every foe, and nothing on an empty tile', () => {
    const state = meadow('master');
    expect(infoAt(state, GOAT)?.title).toContain('Cabra');
    expect(infoAt(state, { x: 5, y: 5 })).toBeNull();
  });
});
