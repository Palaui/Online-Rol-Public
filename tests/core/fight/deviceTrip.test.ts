import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { Character, GameState, Monster } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const CUB = 'monster_wolf_cub';
const HEALER = 'character_lluc';
const WIDTH = 18;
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
    id: 'map_test_braziers',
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
    devices: [{ id: 'device_1', kind: 'brazier' as const, tile: { x: 17, y: 1 }, lit: false }],
  };
  const healer = state.characters[HEALER] as Character;
  const wolf = state.monsters[WOLF] as Monster;
  return {
    ...state,
    maps: { ...state.maps, [plain.id]: plain },
    monsters: { ...state.monsters, [WOLF]: { ...wolf, boss: { shield: 'devices' } } },
    characters: {
      ...state.characters,
      [HEALER]: {
        ...healer,
        weapons: [...healer.weapons, { kind: 'weapon', weapon: 'weapon_hunting_bow', gems: [] }],
      },
    },
  };
}

describe('a party bot on its way to a device it cannot reach this turn', () => {
  it('strikes a foe within reach from where it stops, as a player would on the way', () => {
    const state = campaign();
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_test_braziers',
      characters: Object.keys(state.characters),
      monsters: [
        { template: WOLF, count: 1 },
        { template: CUB, count: 1 },
      ],
    });
    const fight = started.fight as Fight;
    const boss = fight.fighters.find(
      (each) => each.source.kind === 'monster' && each.source.template === WOLF,
    );
    const cub = fight.fighters.find(
      (each) => each.source.kind === 'monster' && each.source.template === CUB,
    );
    const healer = fight.fighters.find(
      (each) => each.source.kind === 'character' && each.source.id === HEALER,
    );
    if (!boss || !cub || !healer) {
      throw new Error('no fighters');
    }
    const others = fight.fighters.filter((each) => each.side === 'party' && each !== healer);
    const corner: Tile[] = [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: 2 },
    ];
    const placed: Fight = {
      ...fight,
      round: 2,
      order: [healer.id, boss.id, cub.id, ...others.map((each) => each.id)],
      turn: 0,
      fighters: fight.fighters.map((each) => {
        if (each.id === boss.id) {
          return { ...each, tile: { x: 10, y: 0 }, rootedRound: 2 };
        }
        if (each.id === cub.id) {
          return { ...each, tile: { x: 6, y: 2 }, rootedRound: 2 };
        }
        if (each.id === healer.id) {
          return { ...each, tile: { x: 2, y: 1 } };
        }
        return { ...each, tile: corner[others.indexOf(each)] ?? { x: 1, y: 0 } };
      }),
    };
    const map = started.maps.map_test_braziers as BattleMap;
    const plan = planTurn({ ...started, fight: placed }, placed, map);
    expect(plan.device).toBeUndefined();
    expect(plan.move?.x ?? 2).toBeGreaterThan(2);
    expect(plan.attack).not.toBeNull();
  });
});
