import { describe, expect, it } from 'vitest';
import { emptyCampaign } from '../../../src/content/sampleCampaign.ts';
import { isCampaignSetup, TABLE_SETUP, withSetup } from '../../../src/core/online/lobby.ts';
import { parseClientMessage } from '../../../src/core/online/protocol.ts';

describe('a new campaign chooses its mode and, alone, its characters (answer 877 A)', () => {
  it('gives a videogame for one player as many blank characters as asked', () => {
    const solo = withSetup(emptyCampaign(), { mode: 'videogame', characters: 4 });
    expect(solo.playMode).toBe('videogame');
    const blanks = Object.values(solo.characters);
    expect(blanks).toHaveLength(4);
    expect(blanks.every((each) => each.creating === true && each.player === undefined)).toBe(true);
    expect(new Set(blanks.map((each) => each.name)).size).toBe(4);
  });

  it('keeps a table with one blank character', () => {
    const table = withSetup(emptyCampaign(), TABLE_SETUP);
    expect(table.playMode).toBe('role');
    expect(Object.keys(table.characters)).toHaveLength(1);
  });

  it('accepts only sound setups from the network', () => {
    expect(isCampaignSetup({ mode: 'videogame', characters: 2 })).toBe(true);
    expect(isCampaignSetup({ mode: 'videogame', characters: 9 })).toBe(false);
    expect(isCampaignSetup({ mode: 'chess', characters: 1 })).toBe(false);
    expect(
      parseClientMessage(
        JSON.stringify({
          type: 'createCampaign',
          name: 'Sol',
          setup: { mode: 'videogame', characters: 3 },
        }),
      ),
    ).toEqual({ type: 'createCampaign', name: 'Sol', setup: { mode: 'videogame', characters: 3 } });
    expect(
      parseClientMessage(JSON.stringify({ type: 'createCampaign', name: 'Sol', setup: 'x' })),
    ).toEqual({ type: 'createCampaign', name: 'Sol' });
  });
});
