import { describe, expect, it } from 'vitest';
import { isShielded } from '../../../src/core/fight/boss.ts';
import { playFight } from '../../../src/core/fight/difficulty.ts';
import { type Fight, freeTiles } from '../../../src/core/fight/fight.ts';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import { deviceShows } from '../../../src/core/map/devices.ts';
import { mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { seededRandom } from '../../../src/core/random.ts';
import type { GameState, Monster } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const ARENA = 'map_riudarenes_arena';
const WOLF = 'monster_grey_wolf';

function shieldedCampaign(): GameState {
  const state = { ...startedCampaign(), profile: 'master' as const };
  const map = state.maps[ARENA] as BattleMap;
  const [first, second] = freeTiles(map, false).filter(
    (tile) => tile.x >= 9 && tile.y >= 7 && tile.y <= 12,
  );
  const wolf = state.monsters[WOLF] as Monster;
  return {
    ...state,
    maps: {
      ...state.maps,
      [ARENA]: {
        ...map,
        devices: [
          { id: 'device_1', kind: 'brazier', tile: first ?? { x: 0, y: 0 }, lit: false },
          { id: 'device_2', kind: 'brazier', tile: second ?? { x: 0, y: 0 }, lit: false },
        ],
      },
    },
    monsters: { ...state.monsters, [WOLF]: { ...wolf, boss: { shield: 'devices' } } },
  };
}

function inCombat(state: GameState): GameState {
  const started = reduce(state, {
    type: 'startFight',
    map: ARENA,
    characters: Object.keys(state.characters),
    monsters: [{ template: WOLF, count: 1 }],
  });
  const fight = started.fight as Fight;
  return reduce(started, {
    type: 'rollInitiative',
    faces: Object.fromEntries(
      fight.fighters.map((each) => [each.id, each.side === 'party' ? 20 : 1]),
    ),
    at: 0,
    reason: '',
  });
}

describe('devices and shields (Mechanics 5.18)', () => {
  it('stand in the way: nobody starts or walks onto a device', async () => {
    const { takenTiles } = await import('../../../src/core/fight/fight.ts');
    const state = inCombat(shieldedCampaign());
    const map = state.maps[ARENA] as BattleMap;
    const device = map.devices?.[0];
    const key = `${device?.tile.x},${device?.tile.y}`;
    expect(freeTiles(map, false).some((tile) => `${tile.x},${tile.y}` === key)).toBe(false);
    expect(takenTiles(state, state.fight as Fight).has(key)).toBe(true);
  });

  it('keeps devices in the map text', () => {
    const map = shieldedCampaign().maps[ARENA] as BattleMap;
    const read = readMapText(mapToText(map));
    expect(typeof read === 'object' && read.devices?.map((each) => each.kind)).toEqual([
      'brazier',
      'brazier',
    ]);
  });

  it('reads Vena crystals, which shine until they are smashed (answer 710 A)', () => {
    const map = shieldedCampaign().maps[ARENA] as BattleMap;
    const written = {
      ...map,
      devices: [{ id: 'device_1', kind: 'crystal' as const, tile: { x: 2, y: 2 }, lit: true }],
    };
    const read = readMapText(mapToText(written));
    const crystal = typeof read === 'object' ? read.devices?.[0] : undefined;
    expect(crystal?.kind).toBe('crystal');
    expect(crystal && deviceShows({ ...crystal, id: 'device_1' }, false)).toBe('lit');
    expect(crystal && deviceShows({ ...crystal, id: 'device_1' }, true)).toBe('broken');
  });

  it('lets the fighter on turn use a device beside it, once, spending its action', () => {
    const state = inCombat(shieldedCampaign());
    const fight = state.fight as Fight;
    const boss = fight.fighters.find((each) => each.side === 'foes');
    const first = fight.fighters.find((each) => each.id === fight.order[0]);
    const device = state.maps[ARENA]?.devices?.[0];
    if (!boss || !first || !device) {
      throw new Error('no setup');
    }
    expect(isShielded(state, fight, boss)).toBe(true);
    expect(reduce(state, { type: 'useDevice', fighter: first.id, device: device.id })).toBe(state);
    const beside: Fight = {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === first.id ? { ...each, tile: { x: device.tile.x + 1, y: device.tile.y } } : each,
      ),
    };
    const used = reduce(
      { ...state, fight: beside },
      {
        type: 'useDevice',
        fighter: first.id,
        device: device.id,
      },
    );
    expect(used.fight?.used).toEqual([device.id]);
    expect(used.fight?.fighters.find((each) => each.id === first.id)?.acted).toBe(true);
    expect(used.log.at(-1)?.kind).toBe('device_brazier');
    const both = { ...used.fight, used: ['device_1', 'device_2'] } as Fight;
    expect(isShielded(used, both, boss)).toBe(false);
  });

  it('does no harm to a shielded boss, and the party bot lights the braziers to win', () => {
    const state = shieldedCampaign();
    const random = seededRandom(5);
    const played = playFight(
      state,
      {
        map: ARENA,
        characters: Object.keys(state.characters),
        monsters: [{ template: WOLF, count: 1 }],
      },
      random,
    );
    expect(played?.outcome.won).toBe(true);
    expect(played?.state.fight?.used?.length).toBe(2);
  });
});
