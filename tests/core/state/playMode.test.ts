import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });

describe('play modes (Screens 4.1)', () => {
  it('start a new game in the mode chosen, as master or as the party', () => {
    const solo = reduce(master(), {
      type: 'startNewGame',
      fresh: sampleCampaign(),
      mode: 'role',
    });
    expect([solo.playMode, solo.profile]).toEqual(['role', 'master']);
    const game = reduce(master(), {
      type: 'startNewGame',
      fresh: sampleCampaign(),
      mode: 'videogame',
    });
    expect([game.playMode, game.profile]).toEqual(['videogame', 'player']);
  });

  it('change at any moment for whoever runs the game, never for a player at a table', () => {
    const game = reduce(master(), { type: 'setPlayMode', mode: 'videogame' });
    expect(game.profile).toBe('player');
    const back = reduce(game, { type: 'setPlayMode', mode: 'role' });
    expect([back.playMode, back.profile]).toEqual(['role', 'master']);
    const player = sampleCampaign();
    expect(reduce(player, { type: 'setPlayMode', mode: 'videogame' })).toBe(player);
  });

  it('are role play for older saves', () => {
    const { playMode: _, ...older } = sampleCampaign();
    expect(restoreState(JSON.stringify({ version: 45, state: older }))?.playMode).toBe('role');
  });
});
