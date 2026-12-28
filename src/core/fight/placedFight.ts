import type { BattleMap } from '../map/battleMap.ts';
import type { GameState } from '../state/gameState.ts';
import { type Fight, WAITING_FOR_INITIATIVE } from './fight.ts';

const placedFights = new WeakMap<BattleMap, { monsters: GameState['monsters']; fight: Fight }>();

export function placedFight(state: GameState, map: BattleMap): Fight {
  const kept = placedFights.get(map);
  if (kept && kept.monsters === state.monsters) {
    return kept.fight;
  }
  const fight = workOutPlacedFight(state, map);
  placedFights.set(map, { monsters: state.monsters, fight });
  return fight;
}

function workOutPlacedFight(state: GameState, map: BattleMap): Fight {
  const fighters = map.foes.flatMap((foe, index) => {
    const monster = state.monsters[foe.template];
    return monster
      ? [
          {
            id: `placed_${map.id}_${index}`,
            name: monster.name,
            side: 'foes' as const,
            source: { kind: 'monster' as const, template: foe.template },
            tile: foe.tile,
            facing: foe.facing,
            wounds: 0,
            initiative: 0,
            moved: 0,
            acted: false,
            cooldowns: {},
            stunnedRound: 0,
            ...(foe.hidden ? { hidden: foe.hidden } : {}),
            ...(monster.size > 1 ? { size: monster.size } : {}),
          },
        ]
      : [];
  });
  return {
    map: map.id,
    round: 1,
    fighters,
    surprise: [],
    order: [],
    turn: WAITING_FOR_INITIATIVE,
    defeated: [],
    exploring: false,
  };
}
