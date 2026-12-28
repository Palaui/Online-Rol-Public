import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { isBackline } from '../../../src/core/fight/bot.ts';
import { arrivalOf, withPartyAt } from '../../../src/core/fight/difficulty.ts';
import { type Fight, type Fighter, fighterHealth } from '../../../src/core/fight/fight.ts';
import { distance } from '../../../src/core/map/pathing.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('simulated fights start where the party arrives (answer 767 A)', () => {
  it('puts the party at the stairs of the Engolidor’s lake, reached from the mine above', () => {
    const state = sampleCampaign();
    expect(arrivalOf(state, 'map_old_mine_lake')).toEqual({ x: 16, y: 0 });
  });

  it('sends the sturdiest front fighter down first and leaves the exit itself free', () => {
    const campaign = startedCampaign();
    const started = reduce(
      { ...campaign, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_old_mine_lake',
        characters: Object.keys(campaign.characters),
        monsters: [],
      },
    );
    const placed = withPartyAt(started, { x: 16, y: 0 });
    const party = (placed.fight as Fight).fighters.filter((each) => each.side === 'party');
    expect(party.some((each) => each.tile.x === 16 && each.tile.y === 0)).toBe(false);
    const away = (each: Fighter) => distance(each.tile, { x: 16, y: 0 });
    const front = party.filter((each) => !isBackline(placed, each));
    const sturdiest = [...front].sort(
      (a, b) => fighterHealth(placed, b).most - fighterHealth(placed, a).most,
    )[0];
    expect(away(sturdiest as Fighter)).toBe(Math.max(...party.map(away)));
    expect(Math.min(...party.map(away))).toBe(1);
  });

  it('keeps the usual spot on a place’s own map and on a road meeting', () => {
    const state = sampleCampaign();
    expect(arrivalOf(state, 'map_old_mine')).toBeUndefined();
    expect(arrivalOf(state, 'map_road_wolves')).toBeUndefined();
  });
});
