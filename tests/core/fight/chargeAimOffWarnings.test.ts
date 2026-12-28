import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const CHARGER = 'character_greta';
const ROWS = ['####.####', '####.####', '.........', '.........', '.........', '.........'];

function campaign(): GameState {
  const state = startedCampaign();
  const arena = state.maps.map_riudarenes_arena as BattleMap;
  const {
    floors: _,
    explored: __,
    ...plain
  } = {
    ...arena,
    id: 'map_test_lane',
    width: 9,
    height: ROWS.length,
    tiles: ROWS.join(''),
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

describe('a party bot with a charge, in the lane a foe has warned', () => {
  it('leaves the lane instead of standing in it to line up its own charge', () => {
    const state = campaign();
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_test_lane',
      characters: Object.keys(state.characters),
      monsters: [{ template: WOLF, count: 1 }],
    });
    const fight = started.fight as Fight;
    const wolf = fight.fighters.find((each) => each.side === 'foes');
    const charger = fight.fighters.find(
      (each) => each.source.kind === 'character' && each.source.id === CHARGER,
    );
    if (!wolf || !charger) {
      throw new Error('no fighters');
    }
    const others = fight.fighters.filter((each) => each.side === 'party' && each !== charger);
    const lane: Tile[] = [1, 2, 3, 4, 5].map((y) => ({ x: 4, y }));
    const placed: Fight = {
      ...fight,
      round: 2,
      order: [charger.id, wolf.id, ...others.map((each) => each.id)],
      turn: 0,
      warnings: [
        {
          by: wolf.id,
          attack: { kind: 'lane', every: 1, damage: 14, reach: 8 },
          tiles: lane,
          facing: 'down',
        },
      ],
      fighters: fight.fighters.map((each) => {
        if (each.id === wolf.id) {
          return { ...each, tile: { x: 4, y: 0 }, facing: 'down', rootedRound: 2 };
        }
        if (each.id === charger.id) {
          return { ...each, tile: { x: 4, y: 4 } };
        }
        return { ...each, tile: { x: others.indexOf(each), y: 5 } };
      }),
    };
    const map = started.maps.map_test_lane as BattleMap;
    const plan = planTurn({ ...started, fight: placed }, placed, map);
    expect((plan.move ?? { x: 4, y: 4 }).x).not.toBe(4);
  });
});
