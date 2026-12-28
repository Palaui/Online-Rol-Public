import { text } from '../content/text/texts.ts';
import { characterName } from '../core/state/beings.ts';
import { LEAVE_CHOICES, type LeaveChoice, leavingVoters } from '../core/state/fightLeaving.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';

const LABELS: Readonly<Record<LeaveChoice, 'leave_go' | 'leave_stay'>> = {
  go: 'leave_go',
  stay: 'leave_stay',
};

export function renderLeaveVote(store: Store, state: GameState): HTMLElement[] {
  const fight = state.fight;
  const leaving = fight?.leaving;
  if (!fight || !leaving) {
    return [];
  }
  const isMaster = state.profile === 'master';
  const party = leavingVoters(state, leaving);
  const missing = party.filter((character) => leaving.votes[character] === undefined);
  const votes = LEAVE_CHOICES.map((choice) => {
    const who = party.filter((character) => leaving.votes[character] === choice);
    const label =
      who.length > 0
        ? `${text(LABELS[choice])} · ${who.map((id) => characterName(state, id)).join(', ')}`
        : text(LABELS[choice]);
    const pick = textButton(
      choice === 'go' ? 'text-button text-button--primary' : 'text-button',
      label,
      () => store.dispatch({ type: 'leaveChoice', choice, character: state.selected }),
    );
    pick.setAttribute('aria-pressed', String(leaving.votes[state.selected] === choice));
    pick.disabled = !party.includes(state.selected);
    return pick;
  });
  const settle = isMaster
    ? [
        element('div', 'party__tools', [
          textButton('text-button', text('leave_master_go'), () =>
            store.dispatch({ type: 'leaveChoice', choice: 'go' }),
          ),
          textButton('text-button', text('leave_master_stay'), () =>
            store.dispatch({ type: 'leaveChoice', choice: 'stay' }),
          ),
        ]),
      ]
    : [];
  return [
    element('section', 'section decision route-stop', [
      element('header', 'section__header', [element('h2', '', [text('leave_title')])]),
      element('p', 'decision__question', [
        text('leave_question', {
          who: characterName(state, leaving.by),
          map: state.maps[fight.map]?.name ?? '',
        }),
      ]),
      element('div', 'party__tools', votes),
      ...(missing.length > 0
        ? [
            element('p', 'field__hint', [
              text('decision_waiting_for', {
                names: missing.map((id) => characterName(state, id)).join(', '),
              }),
            ]),
          ]
        : []),
      ...settle,
    ]),
  ];
}
