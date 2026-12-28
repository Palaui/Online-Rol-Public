import { describe, expect, it } from 'vitest';
import { exitLabel, exitLabelRow } from '../../src/game/map/exitLabels.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('exits are named on the map (Marc, after the Mina Vella playtest)', () => {
  it('names the way out and the stair down to the lake', () => {
    const { maps } = startedCampaign();
    const mine = maps.map_old_mine;
    if (!mine) {
      throw new Error('no mine');
    }
    const [stair, out] = ['map_old_mine_lake', null].map((to) =>
      mine.exits.find((exit) => exit.to === to),
    );
    if (!stair || !out) {
      throw new Error('no exits');
    }
    expect(exitLabel(maps, out)).toBe('🚪 Sortida');
    expect(exitLabel(maps, stair)).toContain('el llac de sota');
    expect(exitLabel(maps, { ...stair, vein: true })).toBeNull();
    expect(exitLabelRow(stair)).toBeLessThan(stair.tile.y);
    expect(exitLabelRow(out)).toBeGreaterThan(out.tile.y);
  });
});
