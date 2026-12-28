import { inReach } from '../fight/attackReach.ts';
import { type Fight, type Fighter, fighterAt, isDown } from '../fight/fight.ts';
import { type BattleMap, type Secret, type Tile, tileKey } from '../map/battleMap.ts';
import { inSight } from '../map/pathing.ts';
import { dropArea, foundBy, isSprung, secretAt, withRubble, withSprung } from '../map/secrets.ts';
import { knowerOf, withFighter, withHealthChange } from './fightState.ts';
import type { GameState } from './gameState.ts';

export function drop(state: GameState, fight: Fight, map: BattleMap, secret: Secret) {
  const area = dropArea(map, secret);
  const keys = new Set(area.map(tileKey));
  let next = state;
  let nextFight = fight;
  for (const fighter of fight.fighters) {
    if (!keys.has(tileKey(fighter.tile)) || isDown(state, fighter)) {
      continue;
    }
    const hurt = withHealthChange(next, nextFight, fighter.id, secret.damage);
    next = hurt.state;
    const struck = hurt.fight.fighters.find((each) => each.id === fighter.id);
    nextFight = struck
      ? withFighter(hurt.fight, { ...struck, stunnedRound: fight.round + 1 })
      : hurt.fight;
  }
  const fallen = withRubble(withSprung(map, secret.id), area);
  return { state: { ...next, maps: { ...next.maps, [map.id]: fallen } }, fight: nextFight };
}

export function droppable(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  range: number,
): Secret | null {
  const secret = secretAt(map, target);
  const ready =
    secret?.kind === 'hanging' &&
    !isSprung(map, secret.id) &&
    foundBy(map, secret.id, knowerOf(user)) &&
    !fighterAt(state, fight, target) &&
    inReach(user.tile, target, range) &&
    inSight(map, user.tile, target);
  return ready && secret ? secret : null;
}
