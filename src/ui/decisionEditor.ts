import { text } from '../content/text/texts.ts';
import {
  type Decision,
  type DecisionOption,
  LONGEST_OPTION,
  LONGEST_QUESTION,
  MOST_OPTIONS,
} from '../core/decisions/decisions.ts';
import { FACTIONS, LARGEST_SHIFT } from '../core/reputation/reputation.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { checkFromValue, checkOptions, checkValue } from './checkChoices.ts';
import { element, textButton } from './dom.ts';
import { field, selectList, textInput } from './formControls.ts';
import { openLivePanel } from './livePanel.ts';
import { factionName } from './reputationText.ts';

function freshId(state: GameState): string {
  let number = Object.keys(state.decisions).length + 1;
  while (`decision_${number}` in state.decisions) {
    number += 1;
  }
  return `decision_${number}`;
}

export function newDecision(root: HTMLElement, store: Store): void {
  const state = store.getState();
  const decision: Decision = {
    id: freshId(state),
    question: text('decision_new_question'),
    status: 'draft',
    votes: {},
    options: [1, 2].map((number) => ({
      id: `option_${number}`,
      text: `${text('decision_new_option')} ${number}`,
    })),
  };
  store.dispatch({ type: 'saveDecision', decision });
  openDecisionEditor(root, store, decision.id);
}

function reputationInputs(option: DecisionOption, change: (option: DecisionOption) => void) {
  return element(
    'div',
    'reputation-inputs',
    FACTIONS.map((faction) => {
      const input = element('input', 'input');
      input.type = 'number';
      input.min = String(-LARGEST_SHIFT);
      input.max = String(LARGEST_SHIFT);
      input.step = '5';
      input.value = String(option.reputation?.[faction] ?? 0);
      input.setAttribute('aria-label', `${option.text}: ${factionName(faction)}`);
      input.addEventListener('change', () => {
        const amount = Math.round(Number(input.value));
        if (!Number.isFinite(amount) || Math.abs(amount) > LARGEST_SHIFT) {
          return;
        }
        const { [faction]: _, ...rest } = option.reputation ?? {};
        change({ ...option, reputation: amount === 0 ? rest : { ...rest, [faction]: amount } });
      });
      return element('label', 'reputation-inputs__row', [
        element('span', '', [factionName(faction)]),
        input,
      ]);
    }),
  );
}

export function openDecisionEditor(root: HTMLElement, store: Store, id: string): void {
  let shape = '';
  const save = (change: Partial<Decision>) => {
    const decision = store.getState().decisions[id];
    if (decision) {
      store.dispatch({ type: 'saveDecision', decision: { ...decision, ...change } });
    }
  };
  openLivePanel(root, store, 'vendor-editor', ({ body, title, close }) => {
    const decision = store.getState().decisions[id];
    if (decision?.status !== 'draft') {
      close();
      return;
    }
    title.textContent = text('decision_editor_title');
    const now = decision.options.map((option) => option.id).join(',');
    if (now === shape) {
      return;
    }
    shape = now;
    const changeOption = (next: DecisionOption) =>
      save({
        options: decision.options.map((option) => (option.id === next.id ? next : option)),
      });
    const question = textInput(
      decision.question,
      LONGEST_QUESTION,
      (value) => {
        if (value.trim()) {
          save({ question: value });
        }
      },
      true,
    );
    const options = decision.options.map((option, index) => {
      const words = textInput(option.text, LONGEST_OPTION, (value) => {
        const current = store.getState().decisions[id]?.options[index];
        if (value.trim() && current) {
          changeOption({ ...current, text: value });
        }
      });
      words.setAttribute('aria-label', `${text('decision_new_option')} ${index + 1}`);
      const remove = textButton(
        'text-button text-button--danger',
        text('decision_option_remove'),
        () => {
          const current = store.getState().decisions[id];
          if (current) {
            save({ options: current.options.filter((each) => each.id !== option.id) });
          }
        },
      );
      remove.disabled = decision.options.length <= 2;
      return element('div', 'section', [
        words,
        field(
          text('decision_option_reputation'),
          reputationInputs(option, (next) => {
            const current = store.getState().decisions[id]?.options[index];
            if (current) {
              changeOption({ ...current, reputation: next.reputation });
            }
          }),
        ),
        element('div', 'map-toolbar__actions', [remove]),
      ]);
    });
    let number = decision.options.length + 1;
    while (decision.options.some((option) => option.id === `option_${number}`)) {
      number += 1;
    }
    const add = textButton('text-button', text('decision_option_add'), () => {
      const current = store.getState().decisions[id];
      if (current) {
        save({
          options: [
            ...current.options,
            { id: `option_${number}`, text: `${text('decision_new_option')} ${number}` },
          ],
        });
      }
    });
    add.disabled = decision.options.length >= MOST_OPTIONS;
    const opens = selectList(
      text('decision_opens'),
      checkOptions(store.getState(), decision.opens),
      checkValue(decision.opens),
      (value) => {
        const current = store.getState().decisions[id];
        if (!current) {
          return;
        }
        const { opens: _, ...rest } = current;
        const next = checkFromValue(value, current.opens);
        store.dispatch({ type: 'saveDecision', decision: next ? { ...rest, opens: next } : rest });
      },
    );
    body.replaceChildren(
      field(text('decision_question'), question),
      field(text('decision_opens'), opens, text('decision_opens_hint')),
      element('h3', '', [text('decision_options')]),
      ...options,
      element('div', 'map-toolbar__actions', [add]),
    );
  });
}
