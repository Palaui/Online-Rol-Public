import { text } from '../content/text/texts.ts';
import {
  type Decision,
  leading,
  openDecisions,
  tally,
  voters,
} from '../core/decisions/decisions.ts';
import { runningStep } from '../core/scenes/scenes.ts';
import { characterName } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import type { EntryContent, EntryContext } from './bookEntries.ts';
import { openDecisionEditor } from './decisionEditor.ts';
import { button, element, textButton } from './dom.ts';
import { factionName } from './reputationText.ts';

const STATUS_ORDER = { open: 0, draft: 1, closed: 2 } as const;

export function visibleDecisions(state: GameState): Decision[] {
  return Object.values(state.decisions)
    .filter((decision) => state.profile === 'master' || decision.status !== 'draft')
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        a.question.localeCompare(b.question, 'ca'),
    );
}

export function decisionWaiting(state: GameState): boolean {
  const open = openDecisions(state);
  if (state.profile === 'master') {
    return open.length > 0;
  }
  return open.some((decision) => decision.votes[state.selected] === undefined);
}

function reputationLine(decision: Decision, option: string): string {
  const shift = decision.options.find((each) => each.id === option)?.reputation ?? {};
  return Object.entries(shift)
    .filter(([, amount]) => amount)
    .map(([faction, amount = 0]) => `${factionName(faction)} ${amount > 0 ? '+' : ''}${amount}`)
    .join(' · ');
}

function optionButtons(store: Store, state: GameState, decision: Decision): HTMLElement[] {
  const counts = tally(decision);
  const best = leading(decision);
  const isMaster = state.profile === 'master';
  const mine = decision.votes[state.selected];
  const canVote = !isMaster && voters(state).includes(state.selected);
  return decision.options.map((option) => {
    const who = Object.entries(decision.votes)
      .filter(([, voted]) => voted === option.id)
      .map(([character]) => characterName(state, character));
    const choice = button(
      'decision__option',
      option.text,
      canVote
        ? () =>
            store.dispatch({
              type: 'voteDecision',
              decision: decision.id,
              character: state.selected,
              option: option.id,
            })
        : () => {},
    );
    choice.disabled = !canVote;
    choice.setAttribute('aria-pressed', String(mine === option.id));
    choice.append(
      element('span', 'decision__text', [
        element('strong', '', [option.text]),
        element('small', '', [
          who.length > 0
            ? text('decision_voted_by', { names: who.join(', ') })
            : text('decision_no_votes'),
        ]),
        ...(isMaster && reputationLine(decision, option.id)
          ? [element('small', 'decision__reputation', [`⚖ ${reputationLine(decision, option.id)}`])]
          : []),
      ]),
      element('span', 'decision__count', [
        ...(best === option.id ? [element('small', '', [text('decision_leading')])] : []),
        element('strong', '', [String(counts[option.id] ?? 0)]),
      ]),
    );
    const row = element('div', 'decision__row', [choice]);
    if (isMaster) {
      row.append(
        textButton('text-button text-button--primary', text('decision_confirm'), () =>
          store.dispatch({ type: 'closeDecision', decision: decision.id, option: option.id }),
        ),
      );
    }
    return row;
  });
}

function missingVoters(state: GameState, decision: Decision): HTMLElement {
  const missing = voters(state).filter((character) => decision.votes[character] === undefined);
  return element('p', 'field__hint', [
    missing.length === 0
      ? text('decision_everyone_voted')
      : text('decision_waiting_for', {
          names: missing.map((id) => characterName(state, id)).join(', '),
        }),
    ...(leading(decision) === null && Object.keys(decision.votes).length > 0
      ? [' ', text(state.playMode === 'videogame' ? 'decision_tie_alone' : 'decision_tie')]
      : []),
  ]);
}

export function decisionBody(store: Store, state: GameState, decision: Decision): HTMLElement[] {
  if (decision.status === 'closed') {
    const chosen = decision.options.find((option) => option.id === decision.chosen);
    return [
      element('p', 'quest-banner quest-banner--done', [
        text('decision_chosen', { option: chosen?.text ?? '?' }),
      ]),
      element(
        'ul',
        'book__facts',
        decision.options.map((option) =>
          element('li', '', [
            `${option.id === decision.chosen ? '✔' : '·'} ${option.text} (${tally(decision)[option.id] ?? 0})`,
          ]),
        ),
      ),
    ];
  }
  if (decision.status === 'draft') {
    return [
      element(
        'ul',
        'book__facts',
        decision.options.map((option) =>
          element('li', '', [
            option.text,
            ...(reputationLine(decision, option.id)
              ? [
                  element('small', 'decision__reputation', [
                    ` ⚖ ${reputationLine(decision, option.id)}`,
                  ]),
                ]
              : []),
          ]),
        ),
      ),
    ];
  }
  return [
    element('div', 'decision__options', optionButtons(store, state, decision)),
    missingVoters(state, decision),
  ];
}

export function renderDecisionCards(store: Store, state: GameState): HTMLElement[] {
  const inScene = runningStep(state)?.decision?.id;
  return openDecisions(state)
    .filter((decision) => decision.id !== inScene)
    .map((decision) =>
      element('section', 'section decision', [
        element('header', 'section__header', [element('h2', '', [text('decision_card_title')])]),
        element('p', 'decision__question', [decision.question]),
        ...(state.profile === 'master'
          ? [element('p', 'field__hint', [text('decision_card_master')])]
          : []),
        ...decisionBody(store, state, decision),
      ]),
    );
}

export function decisionRow(decision: Decision, open: () => void): HTMLElement {
  const row = button('catalogue__entry', decision.question, open);
  const status = text(`decision_status_${decision.status}`);
  row.append(
    element('span', 'catalogue__icon', [
      decision.status === 'closed' ? '✔' : decision.status === 'open' ? '🗳' : '📝',
    ]),
    element('span', 'catalogue__text', [
      element('strong', '', [decision.question]),
      element('small', '', [
        decision.status === 'open'
          ? `${status} · ${text('decision_votes', { count: Object.keys(decision.votes).length })}`
          : status,
      ]),
    ]),
  );
  return row;
}

function masterTools(context: EntryContext, decision: Decision): HTMLElement[] {
  const { root, store } = context;
  const sure = textButton('text-button text-button--danger', text('decision_delete'), () => {
    if (sure.dataset.sure !== 'yes') {
      sure.dataset.sure = 'yes';
      sure.textContent = text('decision_delete_sure');
      return;
    }
    store.dispatch({ type: 'deleteDecision', decision: decision.id });
  });
  return [
    element('div', 'book__tools', [
      ...(decision.status === 'draft'
        ? [
            textButton('text-button text-button--primary', text('decision_open'), () =>
              store.dispatch({ type: 'openDecision', decision: decision.id }),
            ),
            textButton('text-button', '✎', () => openDecisionEditor(root, store, decision.id)),
          ]
        : []),
      ...(decision.status === 'closed'
        ? [
            textButton('text-button', text('decision_reopen'), () =>
              store.dispatch({ type: 'openDecision', decision: decision.id }),
            ),
          ]
        : []),
      sure,
    ]),
  ];
}

export function decisionEntry(context: EntryContext, id: string): EntryContent {
  const { state, store, isMaster } = context;
  const decision = state.decisions[id];
  if (!decision || (!isMaster && decision.status === 'draft')) {
    return { title: '?', badge: '', actions: () => [], render: () => [] };
  }
  return {
    title: text('decision_editor_title'),
    badge: '',
    actions: () => [],
    render: () => [
      element('p', 'book__kind', [text(`decision_status_${decision.status}`)]),
      element('p', 'decision__question', [decision.question]),
      ...decisionBody(store, state, decision),
      ...(isMaster ? masterTools(context, decision) : []),
    ],
  };
}
