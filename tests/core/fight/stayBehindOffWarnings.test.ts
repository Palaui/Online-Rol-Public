import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import { type BattleMap, type Tile, tileKey } from '../../../src/core/map/battleMap.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const HEALER = 'character_lluc';
const TANK = 'character_nil';
const WIDTH = 14;
const HEIGHT = 3;

function campaign(): GameState {
  const state = startedCampaign();
  const arena = state.maps.map_riudarenes_arena as BattleMap;
  const {
    floors: _,
    explored: __,
    ...plain
  } = {
    ...arena,
    id: 'map_test_behind',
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
  return { ...state, maps: { ...state.maps, [plain.id]: plain } };
}

describe('a back-line party bot that would walk ahead of the front', () => {
  it('does not fall back onto a warned tile to stay behind the tank', () => {
    const state = campaign();
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_test_behind',
      characters: Object.keys(state.characters),
      monsters: [{ template: WOLF, count: 1 }],
    });
    const fight = started.fight as Fight;
    const wolf = fight.fighters.find((each) => each.side === 'foes');
    const of = (id: string) =>
      fight.fighters.find((each) => each.source.kind === 'character' && each.source.id === id);
    const healer = of(HEALER);
    const tank = of(TANK);
    if (!wolf || !healer || !tank) {
      throw new Error('no fighters');
    }
    const others = fight.fighters.filter(
      (each) => each.side === 'party' && each !== healer && each !== tank,
    );
    const warned: Tile[] = Array.from({ length: 7 * HEIGHT }, (_, index) => ({
      x: index % 7,
      y: Math.floor(index / 7),
    })).filter((tile) => tile.x !== 6 || tile.y !== 1);
    const placed: Fight = {
      ...fight,
      round: 2,
      order: [healer.id, wolf.id, tank.id, ...others.map((each) => each.id)],
      turn: 0,
      warnings: [{ by: wolf.id, tiles: warned }],
      fighters: fight.fighters.map((each) => {
        if (each.id === wolf.id) {
          return { ...each, tile: { x: 13, y: 1 }, rootedRound: 2 };
        }
        if (each.id === healer.id) {
          return { ...each, tile: { x: 5, y: 1 } };
        }
        if (each.id === tank.id) {
          return { ...each, tile: { x: 6, y: 1 } };
        }
        return { ...each, tile: { x: 0, y: others.indexOf(each) * 2 } };
      }),
    };
    const map = started.maps.map_test_behind as BattleMap;
    const plan = planTurn({ ...started, fight: placed }, placed, map);
    const end = plan.move ?? { x: 5, y: 1 };
    expect(warned.map(tileKey)).not.toContain(tileKey(end));
  });
});
