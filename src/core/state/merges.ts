import { isCreating } from '../character/creation.ts';
import { mayRestyle } from '../character/look.ts';
import { pieceAt } from '../character/slots.ts';
import { withRoll } from '../dice/dice.ts';
import { mergeCost } from '../gems/gems.ts';
import { LAST_FACE, merged, mergedOf, mergePlan, needsRoll, outcomeFor } from '../gems/merging.ts';
import type { Action } from './actions.ts';
import { withCharacter } from './beings.ts';
import type { GameState } from './gameState.ts';
import { withRentedDevice } from './jewellers.ts';

export function merge(state: GameState, action: Extract<Action, { type: 'merge' }>): GameState {
  const character = state.characters[action.character];
  if (isCreating(character) || !mayRestyle(state, action.character)) {
    return state;
  }
  const first = character && mergePlan(state, character, action.slots);
  if (first === 'no_device' && action.rent && character) {
    const spot = action.slots[0];
    const piece = spot ? pieceAt(character, { ...spot, character: character.id }) : undefined;
    const copies = mergeCost(mergedOf(state, piece)?.piece.rarity ?? -1);
    return withRentedDevice(state, character.id, action.rent, copies, (rented) =>
      merge(rented, { ...action, rent: undefined }),
    );
  }
  const plan = first;
  if (!character || typeof plan !== 'object') {
    return state;
  }
  const into = outcomeFor(plan, action.face);
  if (!into) {
    return state;
  }
  const next = withCharacter(state, merged(state, character, plan, into));
  if (!needsRoll(plan)) {
    return next;
  }
  const roll = {
    who: character.name,
    at: action.at,
    reason: action.reason,
    spec: { count: 1, sides: LAST_FACE, modifier: 0 },
    faces: [action.face],
  };
  return { ...next, rolls: withRoll(next.rolls, roll) };
}
