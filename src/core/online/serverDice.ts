import { D20, MOST_DICE, rollFaces, whole } from '../dice/dice.ts';
import type { Action } from '../state/actions.ts';

type Random = () => number;

function d20(random: Random): number {
  return rollFaces(D20, random)[0] ?? 1;
}

function rolledFor(
  faces: Readonly<Record<string, number>>,
  random: Random,
): Record<string, number> {
  return Object.fromEntries(Object.keys(faces).map((id) => [id, d20(random)]));
}

export function withServerDice(action: Action, random: Random): Action {
  switch (action.type) {
    case 'roll':
      return whole(action.roll.spec?.count, 1, MOST_DICE)
        ? { ...action, roll: { ...action.roll, faces: rollFaces(action.roll.spec, random) } }
        : action;
    case 'attack':
    case 'useSpoil':
    case 'answerRoll':
    case 'merge':
      return { ...action, face: d20(random) };
    case 'travel':
    case 'travelTo':
    case 'routeChoice':
    case 'proposeTravel':
    case 'travelVote':
      return { ...action, roll: Math.floor(random() * 100) + 1, pick: random() };
    case 'nightRumour':
      return { ...action, pick: random() };
    case 'rollInitiative':
      return { ...action, faces: rolledFor(action.faces, random) };
    case 'endTurn':
      return action.spots ? { ...action, spots: rolledFor(action.spots, random) } : action;
    case 'claimReward':
      return {
        ...action,
        merges: action.merges.map((merge) => ({ ...merge, face: d20(random) })),
      };
    default:
      return action;
  }
}
