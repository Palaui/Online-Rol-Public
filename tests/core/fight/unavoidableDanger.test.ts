import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { GameState, Monster } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const WIDTH = 6;
const HEIGHT = 3;

function campaign(): GameState {
  const state = { ...startedCampaign(), profile: 'master' as const };
  const arena = state.maps.map_riudarenes_arena as BattleMap;
  const {
    floors: _,
    explored: __,
    ...plain
  } = {
    ...arena,
    id: 'map_test_flooded',
    width: WIDTH,
    height: HEIGHT,
    tiles: '.'.repeat(WIDTH * HEIGHT),
    foes: [],
    vendors: [],
    people: [],
    exits: [],
    secrets: [],
    props: [],
    decor: [],
    found: {},
    sprung: [],
  };
  const wolf = state.monsters[WOLF] as Monster;
  return {
    ...state,
    maps: { ...state.maps, [plain.id]: plain },
    monsters: {
      ...state.monsters,
      [WOLF]: { ...wolf, boss: { warned: [{ kind: 'flood', every: 1, damage: 6, reach: 9 }] } },
    },
  };
}

describe('a party bot under a warning it cannot escape', () => {
  it('still attacks the foe beside it, since every tile it reaches is just as dangerous', () => {
    const started = reduce(campaign(), {
      type: 'startFight',
      map: 'map_test_flooded',
      characters: Object.keys(campaign().characters),
      monsters: [{ template: WOLF, count: 1 }],
    });
    const fight = started.fight as Fight;
    const party = fight.fighters.filter((each) => each.side === 'party');
    const wolf = fight.fighters.find((each) => each.side === 'foes');
    const hero = party[0];
    if (!wolf || !hero) {
      throw new Error('no fighters');
    }
    const everywhere: Tile[] = Array.from({ length: WIDTH * HEIGHT }, (_, index) => ({
      x: index % WIDTH,
      y: Math.floor(index / WIDTH),
    }));
    const spots: Tile[] = [
      { x: 1, y: 1 },
      { x: 5, y: 0 },
      { x: 5, y: 1 },
      { x: 5, y: 2 },
    ];
    const flooded: Fight = {
      ...fight,
      round: 2,
      order: [hero.id, wolf.id, ...party.slice(1).map((each) => each.id)],
      turn: 0,
      warnings: [{ by: wolf.id, tiles: everywhere }],
      fighters: fight.fighters.map((each) =>
        each.side === 'foes'
          ? { ...each, tile: { x: 0, y: 1 } }
          : { ...each, tile: spots[party.indexOf(each)] ?? { x: 0, y: 0 } },
      ),
    };
    const map = started.maps.map_test_flooded as BattleMap;
    expect(planTurn({ ...started, fight: flooded }, flooded, map).attack).not.toBeNull();
  });
});
