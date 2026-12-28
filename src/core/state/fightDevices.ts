import { devicesOn, deviceUsed } from '../fight/boss.ts';
import { currentFighter, type Fight, isDown, isStunned, nearestTile } from '../fight/fight.ts';
import { deviceBeside } from '../map/devices.ts';
import { withFight, withFighter } from './fightState.ts';
import type { GameState } from './gameState.ts';

export function canUseDevice(
  state: GameState,
  fight: Fight,
  fighterId: string,
  deviceId: string,
): boolean {
  const fighter = fight.fighters.find((each) => each.id === fighterId);
  const device = devicesOn(state, fight).find((each) => each.id === deviceId);
  return (
    fighter !== undefined &&
    device !== undefined &&
    !fight.exploring &&
    fighter.side === 'party' &&
    !fighter.acted &&
    !isDown(state, fighter) &&
    !isStunned(fight, fighter) &&
    currentFighter(fight)?.id === fighter.id &&
    !deviceUsed(fight, device.id) &&
    deviceBeside(nearestTile(fighter, device.tile), device)
  );
}

export function useDevice(
  state: GameState,
  fight: Fight,
  fighterId: string,
  deviceId: string,
): GameState {
  const fighter = fight.fighters.find((each) => each.id === fighterId);
  if (!fighter || !canUseDevice(state, fight, fighterId, deviceId)) {
    return state;
  }
  return withFight(
    state,
    withFighter({ ...fight, used: [...(fight.used ?? []), deviceId] }, { ...fighter, acted: true }),
  );
}
