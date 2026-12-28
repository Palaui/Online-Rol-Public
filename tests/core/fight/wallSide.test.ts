import { describe, expect, it } from 'vitest';
import { isNarrow } from '../../../src/core/fight/bot.ts';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('a narrow pass is at most two tiles wide (answer 766 A)', () => {
  const maps = startedCampaign().maps;
  const lake = maps.map_old_mine_lake as BattleMap;
  const bridge = maps.map_old_bridge as BattleMap;

  it('does not take a tile beside a wall of an open room for a pass', () => {
    expect(isNarrow(lake, { x: 3, y: 2 })).toBe(false);
    expect(isNarrow(lake, { x: 1, y: 7 })).toBe(false);
  });

  it('still finds the Pont Vell narrow', () => {
    expect(isNarrow(bridge, { x: 10, y: 6 })).toBe(true);
    expect(isNarrow(bridge, { x: 8, y: 7 })).toBe(true);
  });
});
