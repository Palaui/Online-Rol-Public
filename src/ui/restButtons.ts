import { type TextKey, text } from '../content/text/texts.ts';
import type { RestKind } from '../core/gems/gems.ts';
import type { Store } from '../core/state/store.ts';
import { campKit, isSafe, type RestProblem, restProblem } from '../core/world/rests.ts';
import { element, textButton } from './dom.ts';

const PROBLEM_KEYS: Readonly<Record<RestProblem, TextKey>> = {
  fighting: 'rest_problem_fighting',
  nowhere: 'rest_problem_nowhere',
  already_rested: 'rest_problem_already_rested',
  unsafe: 'rest_problem_unsafe',
  dungeon: 'rest_problem_dungeon',
  no_rest_room: 'rest_problem_no_rest_room',
  room_used: 'rest_problem_room_used',
};

interface RestOption {
  readonly label: string;
  readonly blocked: boolean;
  readonly run: () => void;
}

export function restOptions(store: Store): { options: RestOption[]; note: string } {
  const state = store.getState();
  const option = (rest: RestKind) => {
    const problem = restProblem(state, rest, false);
    const forcing = rest === 'long' && problem === 'unsafe' && state.playMode !== 'videogame';
    const camping =
      rest === 'long' && problem === null && !isSafe(state) && campKit(state) !== null;
    return {
      problem,
      forcing,
      option: {
        label: text(forcing ? 'rest_long_force' : camping ? 'rest_long_camp' : `rest_${rest}`),
        blocked: problem !== null && !forcing,
        run: () => store.dispatch({ type: 'rest', rest, force: forcing }),
      },
    };
  };
  const short = option('short');
  const long = option('long');
  const notes = [short.problem, long.problem].flatMap((problem, index) =>
    problem === null || (index === 1 && long.forcing) ? [] : [text(PROBLEM_KEYS[problem])],
  );
  return { options: [short.option, long.option], note: [...new Set(notes)].join(' ') };
}

export function restButtons(store: Store): HTMLElement {
  const { options, note } = restOptions(store);
  const actions = options.map((option) => {
    const action = textButton('text-button', option.label, option.run);
    action.disabled = option.blocked;
    return action;
  });
  return element('div', 'rest-buttons', [
    element('div', 'map-toolbar__actions', actions),
    ...(note ? [element('p', 'field__hint', [note])] : []),
  ]);
}
