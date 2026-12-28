import { describe, expect, it } from 'vitest';
import { weaponryOf } from '../../../src/core/fight/attackChoices.ts';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const CHARGER = 'character_greta';
const ROWS = ['.........', '.........', '.........', '.........', '.........', '.........'];

function campaign(): GameState {
  const state = startedCampaign();
  const arena = state.maps.map_riudarenes_arena as BattleMap;
  const {
    floors: _,
    explored: __,
    ...plain
  } = {
    ...arena,
    id: 'map_test_landing',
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

describe('a party bot with a charge whose run ends on a warned tile', () => {
  it('does not charge into the warning', () => {
    const state = campaign();
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_test_landing',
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
    const lane: Tile[] = [{ x: 4, y: 1 }];
    const placed: Fight = {
      ...fight,
      round: 2,
      order: [charger.id, wolf.id, ...others.map((each) => each.id)],
      turn: 0,
      warnings: [
        {
          by: wolf.id,
          attack: { kind: 'ring', every: 1, damage: 14, reach: 1 },
          tiles: lane,
        },
      ],
      fighters: fight.fighters.map((each) => {
        if (each.id === wolf.id) {
          return { ...each, tile: { x: 4, y: 0 }, facing: 'down', rootedRound: 2 };
        }
        if (each.id === charger.id) {
          return { ...each, tile: { x: 4, y: 4 }, facing: 'up' };
        }
        return { ...each, tile: { x: others.indexOf(each), y: 5 } };
      }),
    };
    const map = started.maps.map_test_landing as BattleMap;
    const plan = planTurn({ ...started, fight: placed }, placed, map);
    const being = started.characters[CHARGER];
    const weaponry = plan.attack && being && weaponryOf(started, being, plan.attack.choice);
    expect(weaponry ? weaponry.skill.effect : 'none').not.toBe('charge');
  });
});
