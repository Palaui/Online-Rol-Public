import type { Fight, Fighter } from './fight.ts';

const FIGHTER_STATES = [
  'stunned',
  'rooted',
  'chilled',
  'prey',
  'marked',
  'hooked',
  'taunted',
  'reloading',
  'thrown',
] as const;
type FighterState = (typeof FIGHTER_STATES)[number];

export const STATE_ICONS: Readonly<Record<FighterState, string>> = {
  stunned: '💫',
  rooted: '🪨',
  chilled: '❄️',
  prey: '🎯',
  marked: '📍',
  hooked: '⛓️',
  taunted: '😠',
  reloading: '⏳',
  thrown: '🗡️',
};

function still(round: number | undefined, now: number): boolean {
  return round !== undefined && round >= now;
}

export function fighterStates(fight: Fight, fighter: Fighter): FighterState[] {
  const now = fight.round;
  const holds: Readonly<Record<FighterState, boolean>> = {
    stunned: still(fighter.stunnedRound, now),
    rooted: still(fighter.rootedRound, now),
    chilled: still(fighter.chilledRound, now),
    prey: fighter.prey === true,
    marked: fighter.marked === true && fighter.prey !== true,
    hooked: fighter.hookedBy !== undefined,
    taunted: fighter.taunt !== undefined,
    reloading: still(fighter.reloading?.round, now),
    thrown: fighter.thrown !== undefined,
  };
  return FIGHTER_STATES.filter((state) => holds[state]);
}
