import { describe, expect, it } from 'vitest';
import { placedFight } from '../../../src/core/fight/placedFight.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('the foes placed on a map, shown before a fight (Screens)', () => {
  it('stand where the map puts them, as foes waiting for the initiative', () => {
    const state = startedCampaign();
    const map = Object.values(state.maps).find((each) => each.foes.length > 0);
    if (!map) {
      throw new Error('no map with foes');
    }
    const fight = placedFight(state, map);
    expect(fight.map).toBe(map.id);
    expect(fight.fighters).toHaveLength(
      map.foes.filter((foe) => foe.template in state.monsters).length,
    );
    expect(fight.fighters.every((fighter) => fighter.side === 'foes')).toBe(true);
    expect(fight.fighters[0]?.tile).toEqual(map.foes[0]?.tile);
    expect(placedFight(state, map)).toBe(fight);
  });
});
