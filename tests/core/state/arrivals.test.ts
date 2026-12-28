import { describe, expect, it } from 'vitest';
import type { Fight } from '../../../src/core/fight/fight.ts';
import { tileKey } from '../../../src/core/map/battleMap.ts';
import { reachable } from '../../../src/core/map/pathing.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('arriving through a stair (playtest: a mate was put on the grass outside the mill)', () => {
  it('places every member where they can walk to from the stair, never behind a wall', () => {
    const base: GameState = { ...startedCampaign(), profile: 'master', playMode: 'videogame' };
    const library = reduce(base, {
      type: 'startFight',
      map: 'map_mill_library',
      characters: Object.keys(base.characters),
      monsters: [],
      exploring: true,
    });
    const fight = library.fight as Fight;
    const first = fight.fighters.find((each) => each.side === 'party');
    if (!first) {
      throw new Error('no party');
    }
    const beside = reduce(library, {
      type: 'moveFighter',
      fighter: first.id,
      to: { x: 4, y: 5 },
      free: true,
    });
    const down = reduce(beside, { type: 'takeExit', fighter: first.id, tile: { x: 4, y: 4 } });
    const mill = down.maps.map_mill_ground;
    expect(down.fight?.map).toBe('map_mill_ground');
    if (!mill || !down.fight) {
      return;
    }
    const steps = reachable(mill, { x: 9, y: 8 }, 8);
    for (const each of down.fight.fighters.filter((fighter) => fighter.side === 'party')) {
      expect(steps.has(tileKey(each.tile)), `${each.name} at ${each.tile.x},${each.tile.y}`).toBe(
        true,
      );
    }
  });
});
