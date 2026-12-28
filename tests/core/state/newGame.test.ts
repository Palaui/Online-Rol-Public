import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

describe('a new game (Screens 1)', () => {
  it('lets the master start the valley again, staying master', () => {
    const played: GameState = {
      ...sampleCampaign(),
      profile: 'master',
      journey: { ...sampleCampaign().journey, time: 999 },
    };
    const fresh = sampleCampaign();
    const started = reduce(played, { type: 'startNewGame', fresh, mode: 'role' });
    expect(started.journey.time).toBe(fresh.journey.time);
    expect(started.profile).toBe('master');
  });

  it('is refused to players, and for a broken state', () => {
    const player = sampleCampaign();
    expect(reduce(player, { type: 'startNewGame', fresh: sampleCampaign(), mode: 'role' })).toBe(
      player,
    );
    const master: GameState = { ...sampleCampaign(), profile: 'master' };
    const broken = { ...sampleCampaign(), gems: 'nope' } as unknown as GameState;
    expect(reduce(master, { type: 'startNewGame', fresh: broken, mode: 'role' })).toBe(master);
  });
});
