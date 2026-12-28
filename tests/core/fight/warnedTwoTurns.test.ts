import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const HEALER = 'character_lluc';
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
    id: 'map_test_tide',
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
  const healer = state.characters[HEALER] as Character;
  return {
    ...state,
    maps: { ...state.maps, [plain.id]: plain },
    characters: {
      ...state.characters,
      [HEALER]: {
        ...healer,
        weapons: [...healer.weapons, { kind: 'weapon', weapon: 'weapon_hunting_bow', gems: [] }],
      },
    },
  };
}

describe('a party bot under a warning too wide to leave in one turn', () => {
  it('walks toward the safe ground while it shoots, to be out by its next turn', () => {
    const state = campaign();
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_test_tide',
      characters: Object.keys(state.characters),
      monsters: [{ template: WOLF, count: 1 }],
    });
    const fight = started.fight as Fight;
    const wolf = fight.fighters.find((each) => each.side === 'foes');
    const healer = fight.fighters.find(
      (each) => each.source.kind === 'character' && each.source.id === HEALER,
    );
    if (!wolf || !healer) {
      throw new Error('no fighters');
    }
    const others = fight.fighters.filter((each) => each.side === 'party' && each !== healer);
    const tide: Tile[] = Array.from({ length: 10 * HEIGHT }, (_, index) => ({
      x: index % 10,
      y: Math.floor(index / 10),
    }));
    const corner: Tile[] = [
      { x: 13, y: 0 },
      { x: 13, y: 1 },
      { x: 13, y: 2 },
    ];
    const placed: Fight = {
      ...fight,
      round: 2,
      order: [healer.id, wolf.id, ...others.map((each) => each.id)],
      turn: 0,
      warnings: [{ by: wolf.id, tiles: tide }],
      fighters: fight.fighters.map((each) => {
        if (each.id === wolf.id) {
          return { ...each, tile: { x: 0, y: 1 }, rootedRound: 2 };
        }
        if (each.id === healer.id) {
          return { ...each, tile: { x: 3, y: 1 } };
        }
        return { ...each, tile: corner[others.indexOf(each)] ?? { x: 12, y: 0 } };
      }),
    };
    const map = started.maps.map_test_tide as BattleMap;
    const plan = planTurn({ ...started, fight: placed }, placed, map);
    expect(plan.move?.x ?? 3).toBeGreaterThan(3);
    expect(plan.attack).not.toBeNull();
  });
});
