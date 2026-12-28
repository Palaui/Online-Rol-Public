import { text } from '../content/text/texts.ts';
import { button, element } from './dom.ts';

export function field(label: string, control: HTMLElement, hint = ''): HTMLElement {
  const typed = control.matches('input, select, textarea') ? [control] : [];
  for (const each of typed) {
    if (!each.hasAttribute('aria-label')) {
      each.setAttribute('aria-label', label);
    }
  }
  return element('div', 'field', [
    element('span', 'field__label', [label]),
    control,
    ...(hint ? [element('small', 'field__hint', [hint])] : []),
  ]);
}

export function textInput(
  value: string,
  longest: number,
  onInput: (value: string) => void,
  multiline = false,
): HTMLInputElement | HTMLTextAreaElement {
  const input = multiline ? element('textarea', 'input input--area') : element('input', 'input');
  input.value = value;
  input.maxLength = longest;
  input.addEventListener('input', () => onInput(input.value));
  return input;
}

export function stepper(
  label: string,
  value: number,
  lowest: number,
  highest: number,
  onChange: (value: number) => void,
  show: (value: number) => string = String,
): HTMLElement {
  let current = value;
  const shown = element('span', 'stepper__value', [show(current)]);
  const change = (by: number) => {
    current = Math.min(highest, Math.max(lowest, current + by));
    shown.textContent = show(current);
    onChange(current);
  };
  const less = button('round-button', text('decrease', { label }), () => change(-1));
  less.textContent = '−';
  const more = button('round-button', text('increase', { label }), () => change(1));
  more.textContent = '+';
  return element('div', 'stepper', [element('span', 'stepper__label', [label]), less, shown, more]);
}

interface Choice<T> {
  readonly value: T;
  readonly label: string;
  readonly content: string;
  readonly color?: string;
}

export function choices<T>(
  options: readonly Choice<T>[],
  selected: T,
  onChoose: (value: T) => void,
  locked = false,
): HTMLElement {
  const buttons = options.map((option) => {
    const choice = button('choice', option.label, () => {
      for (const each of buttons) {
        each.setAttribute('aria-pressed', String(each === choice));
      }
      onChoose(option.value);
    });
    choice.innerHTML = option.content;
    choice.setAttribute('aria-pressed', String(option.value === selected));
    choice.disabled = locked && option.value !== selected;
    if (option.color) {
      choice.style.setProperty('--choice', option.color);
    }
    return choice;
  });
  return element('div', 'choices', buttons);
}

export function toggles<T>(
  options: readonly Choice<T>[],
  selected: readonly T[],
  onChange: (selected: T[]) => void,
): HTMLElement {
  let current = [...selected];
  const buttons = options.map((option) => {
    const toggle = button('choice', option.label, () => {
      current = current.includes(option.value)
        ? current.filter((each) => each !== option.value)
        : [...current, option.value];
      toggle.setAttribute('aria-pressed', String(current.includes(option.value)));
      onChange(current);
    });
    toggle.innerHTML = option.content;
    toggle.setAttribute('aria-pressed', String(current.includes(option.value)));
    if (option.color) {
      toggle.style.setProperty('--choice', option.color);
    }
    return toggle;
  });
  return element('div', 'choices', buttons);
}

export function selectList(
  label: string,
  options: readonly { readonly value: string; readonly label: string }[],
  selected: string,
  onChange: (value: string) => void,
): HTMLSelectElement {
  const select = element('select', 'input');
  select.setAttribute('aria-label', label);
  for (const option of options) {
    const item = element('option', '', [option.label]);
    item.value = option.value;
    item.selected = option.value === selected;
    select.append(item);
  }
  select.addEventListener('change', () => onChange(select.value));
  return select;
}
