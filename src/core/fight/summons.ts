import { strideOf } from '../character/stats.ts';
import { canStand, footprint, type Tile, tileKey } from '../map/battleMap.ts';
import { inSight } from '../map/pathing.ts';
import type { GameState } from '../state/gameState.ts';
import { bossRulesOf, devicesLeft } from './boss.ts';
import { type Fight, type Fighter, isDown, takenTiles } from './fight.ts';

const SUMMON_REACH = 4;

export const FORM_ARRIVED = 'formArrived';

interface Summoned {
  readonly boss: string;
  readonly ids: readonly string[];
}

function ringTiles(from: Tile, reach: number): Tile[] {
  const tiles: Tile[] = [];
  for (let ring = 1; ring <= reach; ring += 1) {
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === ring) {
          tiles.push({ x: from.x + dx, y: from.y + dy });
        }
      }
    }
  }
  return tiles;
}

function calls(state: GameState, fight: Fight, boss: Fighter): number {
  const summon = bossRulesOf(state, boss)?.summon;
  if (
    !summon ||
    isDown(state, boss) ||
    (fight.round % summon.every !== 0 && boss.cooldowns[FORM_ARRIVED] === undefined) ||
    (summon.untilDevices === true && devicesLeft(state, fight).length === 0)
  ) {
    return 0;
  }
  const standing = fight.fighters.filter(
    (each) => each.summoner === boss.id && !isDown(state, each),
  ).length;
  return Math.max(0, Math.min(summon.count, summon.most - standing));
}

export function withSummons(
  state: GameState,
  fight: Fight,
): { readonly fight: Fight; readonly summoned: readonly Summoned[] } {
  const map = state.maps[fight.map];
  if (!map || fight.exploring) {
    return { fight, summoned: [] };
  }
  let fighters = fight.fighters.map((each) => {
    if (each.cooldowns[FORM_ARRIVED] === undefined) {
      return each;
    }
    const { [FORM_ARRIVED]: _, ...cooldowns } = each.cooldowns;
    return { ...each, cooldowns };
  });
  const summoned: Summoned[] = [];
  for (const boss of fight.fighters) {
    const count = calls(state, fight, boss);
    const summon = bossRulesOf(state, boss)?.summon;
    const monster = summon && state.monsters[summon.template];
    if (count === 0 || !summon || !monster) {
      continue;
    }
    const taken = takenTiles(state, { ...fight, fighters });
    const stride = strideOf(state, monster);
    const ids: string[] = [];
    for (const tile of ringTiles(boss.tile, SUMMON_REACH)) {
      if (ids.length === count) {
        break;
      }
      const cover = footprint(tile, monster.size).map(tileKey);
      if (
        !canStand(map, tile, monster.size, stride) ||
        cover.some((key) => taken.has(key)) ||
        !inSight(map, boss.tile, tile)
      ) {
        continue;
      }
      const same = fighters.filter(
        (each) => each.source.kind === 'monster' && each.source.template === summon.template,
      ).length;
      const id = `fighter_${fighters.length + 1}`;
      fighters = [
        ...fighters,
        {
          id,
          name: `${monster.name} ${same + 1}`,
          side: 'foes',
          source: { kind: 'monster', template: summon.template },
          tile,
          facing: boss.facing,
          wounds: 0,
          initiative: boss.initiative,
          moved: 0,
          acted: false,
          cooldowns: {},
          stunnedRound: 0,
          summoner: boss.id,
          ...(monster.size > 1 ? { size: monster.size } : {}),
        },
      ];
      for (const key of cover) {
        taken.add(key);
      }
      ids.push(id);
    }
    if (ids.length > 0) {
      summoned.push({ boss: boss.id, ids });
    }
  }
  const changed = summoned.length > 0 || fighters.some((each, at) => each !== fight.fighters[at]);
  return { fight: changed ? { ...fight, fighters } : fight, summoned };
}
