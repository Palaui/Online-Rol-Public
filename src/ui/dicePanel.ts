import { text } from '../content/text/texts.ts';
import {
  criticalOf,
  type DiceSpec,
  hiddenShift,
  LARGEST_MODIFIER,
  LONGEST_REASON,
  MOST_DICE,
  MOST_SIDES,
  notation,
  type Roll,
  realTotal,
  rollFaces,
  rollsFor,
  shownTotal,
  USUAL_SIDES,
} from '../core/dice/dice.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, closeButton, element } from './dom.ts';
import { choices, field, stepper, textInput } from './formControls.ts';
import { signed } from './piecePresenter.ts';
import { rollText } from './rollText.ts';

function whoRolls(state: GameState): string {
  return state.profile === 'master'
    ? text('dice_master')
    : (state.characters[state.selected]?.name ?? text('dice_master'));
}

function faceChips(roll: Roll): HTMLElement {
  return element(
    'div',
    'dice__faces',
    roll.faces.map((face) => {
      const critical = criticalOf(roll, face);
      return element('span', `dice__face${critical ? ` dice__face--${critical}` : ''}`, [
        String(face),
      ]);
    }),
  );
}

function totalLine(roll: Roll, isMaster: boolean): HTMLElement {
  const hidden = hiddenShift(roll);
  return element('span', 'dice__total', [
    String(isMaster ? realTotal(roll) : shownTotal(roll)),
    ...(isMaster && hidden !== 0
      ? [element('small', 'dice__hidden', [text('dice_hidden', { value: signed(hidden) })])]
      : []),
  ]);
}

function criticalNote(roll: Roll): HTMLElement[] {
  const notes = roll.faces.map((face) => criticalOf(roll, face));
  if (notes.includes('high')) {
    return [element('strong', 'dice__note dice__note--high', [text('dice_critical_high')])];
  }
  return notes.includes('low')
    ? [element('strong', 'dice__note dice__note--low', [text('dice_critical_low')])]
    : [];
}

function logLine(roll: Roll, isMaster: boolean): HTMLElement {
  const time = new Date(roll.at).toLocaleTimeString('ca', { hour: '2-digit', minute: '2-digit' });
  const reason = roll.reason ? ` · ${roll.reason}` : '';
  return element('li', 'dice__line', [
    element('span', 'dice__who', [`${roll.who} · ${time}${reason}`]),
    element('span', 'dice__what', [`${rollText(roll, isMaster)} →`]),
    totalLine(roll, isMaster),
  ]);
}

export function openDicePanel(root: HTMLElement, store: Store, signer?: string): void {
  let spec: DiceSpec = { count: 1, sides: 20, modifier: 0 };
  let reason = '';
  let sentAt: number | null = null;
  const overlay = element('div', 'catalogue');
  const result = element('div', 'dice__result');
  const log = element('div', 'dice__log');
  const controls = element('div', 'dice__controls');
  const rollButton = button(
    'text-button text-button--primary dice__roll',
    text('dice_open'),
    () => {
      const state = store.getState();
      const sent: Roll = {
        who: signer ?? whoRolls(state),
        at: Date.now(),
        reason: reason.trim(),
        spec,
        faces: rollFaces(spec, Math.random),
      };
      sentAt = sent.at;
      store.dispatch({ type: 'roll', roll: sent });
    },
  );
  const showControls = () => {
    rollButton.textContent = `🎲 ${text('dice_roll', { notation: notation(spec) })}`;
    controls.replaceChildren(
      choices(
        USUAL_SIDES.map((sides) => ({
          value: sides,
          label: text('dice_sides_choice', { value: sides }),
          content: text('dice_sides_choice', { value: sides }),
        })),
        spec.sides,
        (sides) => {
          spec = { ...spec, sides };
          showControls();
        },
      ),
      element('div', 'steppers', [
        stepper(text('dice_count'), spec.count, 1, MOST_DICE, (count) => {
          spec = { ...spec, count };
          rollButton.textContent = `🎲 ${text('dice_roll', { notation: notation(spec) })}`;
        }),
        stepper(text('dice_sides'), spec.sides, 2, MOST_SIDES, (sides) => {
          spec = { ...spec, sides };
          showControls();
        }),
        stepper(
          text('dice_modifier'),
          spec.modifier,
          -LARGEST_MODIFIER,
          LARGEST_MODIFIER,
          (modifier) => {
            spec = { ...spec, modifier };
            rollButton.textContent = `🎲 ${text('dice_roll', { notation: notation(spec) })}`;
          },
        ),
      ]),
    );
  };
  const reasonInput = textInput('', LONGEST_REASON, (value) => {
    reason = value;
  });
  reasonInput.setAttribute('aria-label', text('dice_reason'));
  const render = () => {
    const state = store.getState();
    const isMaster = state.profile === 'master';
    const last = sentAt === null ? null : state.rolls.find((roll) => roll.at === sentAt);
    result.replaceChildren(
      ...(last
        ? [
            element('div', 'dice__big', [totalLine(last, isMaster)]),
            faceChips(last),
            ...criticalNote(last),
          ]
        : []),
    );
    const rolls = [...rollsFor(state.rolls, isMaster)].reverse();
    log.replaceChildren(
      element('h3', '', [text('dice_log')]),
      rolls.length > 0
        ? element(
            'ul',
            'dice__lines',
            rolls.map((roll) => logLine(roll, isMaster)),
          )
        : element('p', 'field__hint', [text('dice_log_empty')]),
    );
  };
  const unsubscribe = store.subscribe(render);
  const close = () => {
    unsubscribe();
    overlay.remove();
  };
  const closeIcon = closeButton(text('close'), close);
  overlay.append(
    element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [element('h2', '', [text('dice_title')]), closeIcon]),
      controls,
      field(text('dice_reason'), reasonInput),
      element('div', 'party__tools', [rollButton]),
      result,
      log,
    ]),
  );
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
  showControls();
  render();
}
