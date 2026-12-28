import { describe, expect, it } from 'vitest';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import { isSprung, withSprung } from '../../../src/core/map/secrets.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MAP = 'map_black_spring';

function enter(state: GameState): GameState {
  return reduce(state, {
    type: 'startFight',
    map: MAP,
    characters: ['character_nil'],
    monsters: [],
    exploring: true,
  });
}

describe('leaving a dungeon before it is won (Marc, after the videogame playtest)', () => {
  it('brings its foes back when the party returns, but not the loot it already took', () => {
    const base: GameState = { ...startedCampaign(), profile: 'master' };
    const inside = enter(base);
    const fight = inside.fight as Fight;
    const foes = fight.fighters.filter((each) => each.side === 'foes');
    const chest = inside.maps[MAP]?.secrets.find((each) => each.kind === 'chest');
    expect(foes.length).toBeGreaterThan(0);
    expect(chest).toBeDefined();
    const beaten = foes[0];
    const looted: GameState = {
      ...inside,
      maps: { ...inside.maps, [MAP]: withSprung(inside.maps[MAP] as BattleMap, chest?.id ?? '') },
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === beaten?.id ? { ...each, wounds: 999 } : each,
        ),
      },
    };
    const left = reduce(looted, { type: 'endFight', pieces: [], rolls: [] });
    expect(left.fight).toBeNull();
    expect(left.progress.wonMaps).not.toContain(MAP);
    const back = enter(left);
    const again = (back.fight as Fight).fighters.filter((each) => each.side === 'foes');
    expect(again).toHaveLength(foes.length);
    expect(again.every((each) => (each.wounds ?? 0) === 0)).toBe(true);
    expect(isSprung(back.maps[MAP] as BattleMap, chest?.id ?? '')).toBe(true);
  });
});
