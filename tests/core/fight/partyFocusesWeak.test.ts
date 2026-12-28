import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const ATTACKER = 'character_berta';
const WIDTH = 9;
const HEIGHT = 5;

function campaign(): GameState {
  const state = startedCampaign();
  const arena = state.maps.map_riudarenes_arena as BattleMap;
  const {
    floors: _,
    explored: __,
    ...plain
  } = {
    ...arena,
    id: 'map_test_focus',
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

describe('a party bot between a fresh foe and a nearly felled one', () => {
  for (const [fresh, worn] of [
    [
      { x: 3, y: 2 },
      { x: 5, y: 2 },
    ],
    [
      { x: 5, y: 2 },
      { x: 3, y: 2 },
    ],
  ] as [Tile, Tile][]) {
    it(`finishes the nearly felled one, as a player would (worn at ${worn.x})`, () => {
      const state = campaign();
      const started = reduce(state, {
        type: 'startFight',
        map: 'map_test_focus',
        characters: Object.keys(state.characters),
        monsters: [{ template: WOLF, count: 2 }],
      });
      const fight = started.fight as Fight;
      const [first, second] = fight.fighters.filter((each) => each.side === 'foes');
      const attacker = fight.fighters.find(
        (each) => each.source.kind === 'character' && each.source.id === ATTACKER,
      );
      if (!first || !second || !attacker) {
        throw new Error('no fighters');
      }
      const others = fight.fighters.filter((each) => each.side === 'party' && each !== attacker);
      const nearlyFelled = fighterHealth(started, second).most - 2;
      const placed: Fight = {
        ...fight,
        round: 2,
        order: [attacker.id, first.id, second.id, ...others.map((each) => each.id)],
        turn: 0,
        fighters: fight.fighters.map((each) => {
          if (each.id === first.id) {
            return { ...each, tile: fresh, rootedRound: 2 };
          }
          if (each.id === second.id) {
            return { ...each, tile: worn, rootedRound: 2, wounds: nearlyFelled };
          }
          if (each.id === attacker.id) {
            return { ...each, tile: { x: 4, y: 2 } };
          }
          return { ...each, tile: { x: others.indexOf(each), y: 0 } };
        }),
      };
      const map = started.maps.map_test_focus as BattleMap;
      const plan = planTurn({ ...started, fight: placed }, placed, map);
      expect(plan.attack?.target).toEqual(worn);
    });
  }
});
