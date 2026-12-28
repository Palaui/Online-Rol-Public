import { voters } from '../decisions/decisions.ts';
import type { Fight } from '../fight/fight.ts';
import { withFight } from './fightState.ts';
import type { GameState } from './gameState.ts';

export const LEAVE_CHOICES = ['go', 'stay'] as const;
export type LeaveChoice = (typeof LEAVE_CHOICES)[number];

export interface Leaving {
  readonly by: string;
  readonly votes: Readonly<Record<string, LeaveChoice>>;
}

export type LeaveAction = {
  readonly type: 'leaveChoice';
  readonly choice: LeaveChoice;
  readonly character?: string;
};

function settled(state: GameState, fight: Fight, choice: LeaveChoice): GameState {
  if (choice === 'go') {
    return { ...state, fight: null };
  }
  const { leaving: _, ...stay } = fight;
  return withFight(state, stay);
}

export function leavingVoters(state: GameState, leaving: Leaving): string[] {
  const party = voters(state);
  return party.length > 0 ? party : [leaving.by];
}

function counted(state: GameState, fight: Fight, leaving: Leaving): GameState {
  const party = leavingVoters(state, leaving);
  const going = party.filter((each) => leaving.votes[each] === 'go').length;
  const staying = party.filter((each) => leaving.votes[each] === 'stay').length;
  if (going * 2 > party.length) {
    return settled(state, fight, 'go');
  }
  if (staying * 2 >= party.length) {
    return settled(state, fight, 'stay');
  }
  return withFight(state, { ...fight, leaving });
}

export function proposeLeaving(state: GameState, fight: Fight, character: string): GameState {
  if (!fight.exploring || fight.leaving) {
    return state;
  }
  return withFight(state, { ...fight, leaving: { by: character, votes: {} } });
}

export function reduceLeaving(state: GameState, action: LeaveAction): GameState {
  const fight = state.fight;
  const leaving = fight?.leaving;
  if (!fight || !leaving) {
    return state;
  }
  if (action.character === undefined) {
    return state.profile === 'master' ? settled(state, fight, action.choice) : state;
  }
  const own = state.profile === 'master' || action.character === state.selected;
  if (!own || !leavingVoters(state, leaving).includes(action.character)) {
    return state;
  }
  return counted(state, fight, {
    ...leaving,
    votes: { ...leaving.votes, [action.character]: action.choice },
  });
}
