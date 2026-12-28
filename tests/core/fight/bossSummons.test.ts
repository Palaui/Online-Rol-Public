import { describe, expect, it } from 'vitest';
import { type Fight, freeTiles } from '../../../src/core/fight/fight.ts';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import { withHealthChange } from '../../../src/core/state/fightState.ts';
import type { GameState, Monster } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const ARENA = 'map_riudarenes_arena';
const WOLF = 'monster_grey_wolf';
const CUB = 'monster_wolf_cub';

function callingCampaign(untilDevices: boolean): GameState {
  const state = { ...startedCampaign(), profile: 'master' as const };
  const map = state.maps[ARENA] as BattleMap;
  const [tile] = freeTiles(map, false).filter((tile) => tile.x >= 9 && tile.y >= 7 && tile.y <= 12);
  const wolf = state.monsters[WOLF] as Monster;
  return {
    ...state,
    maps: {
      ...state.maps,
      [ARENA]: {
        ...map,
        devices: [{ id: 'device_1', kind: 'brazier', tile: tile ?? { x: 0, y: 0 }, lit: false }],
      },
    },
    monsters: {
      ...state.monsters,
      [WOLF]: {
        ...wolf,
        boss: { summon: { template: CUB, count: 2, every: 2, most: 3, untilDevices } },
      },
    },
  };
}

function nextRound(state: GameState): GameState {
  const fight = state.fight as Fight;
  const waiting = { ...state, fight: { ...fight, turn: -1, round: fight.round + 1 } };
  return reduce(waiting, {
    type: 'rollInitiative',
    faces: Object.fromEntries(fight.fighters.map((each) => [each.id, 10])),
    at: 0,
    reason: '',
  });
}

function started(state: GameState): GameState {
  return reduce(state, {
    type: 'startFight',
    map: ARENA,
    characters: Object.keys(state.characters),
    monsters: [{ template: WOLF, count: 1 }],
  });
}

const cubs = (state: GameState) =>
  (state.fight as Fight).fighters.filter(
    (each) => each.source.kind === 'monster' && each.source.template === CUB,
  );

describe('boss summons (Mechanics 5.18)', () => {
  it('calls helpers every few rounds, up to the most standing, right after the boss', () => {
    const fight = started(callingCampaign(false));
    const one = nextRound({ ...fight, fight: { ...(fight.fight as Fight), round: 0 } });
    expect(cubs(one)).toHaveLength(0);
    const two = nextRound(one);
    expect(cubs(two)).toHaveLength(2);
    const order = (two.fight as Fight).order;
    const boss = (two.fight as Fight).fighters.find(
      (each) => each.side === 'foes' && !each.summoner,
    );
    const at = order.indexOf(boss?.id ?? '');
    expect(order.slice(at + 1, at + 3)).toEqual(cubs(two).map((each) => each.id));
    expect(cubs(two).every((each) => each.summoner === boss?.id)).toBe(true);
    expect(two.log.some((entry) => entry.kind === 'summoned')).toBe(true);
    const four = nextRound(nextRound(two));
    expect(cubs(four)).toHaveLength(3);
  });

  it('stops calling once every device of the map is used, when the rule says so', () => {
    const fight = started(callingCampaign(true));
    const used = { ...fight, fight: { ...(fight.fight as Fight), round: 1, used: ['device_1'] } };
    expect(cubs(nextRound(used))).toHaveLength(0);
    const open = { ...fight, fight: { ...(fight.fight as Fight), round: 1 } };
    const called = nextRound(open);
    expect(cubs(called)).toHaveLength(2);
    const cub = cubs(called)[0];
    const felled = withHealthChange(called, called.fight as Fight, cub?.id ?? '', 99);
    expect(felled.fight.defeated).toEqual([]);
  });
});
