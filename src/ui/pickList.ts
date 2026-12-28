import { element } from './dom.ts';

export interface PickOption<T> {
  readonly value: T;
  readonly title: string;
  readonly details: readonly string[];
}

export function pickList<T>(
  label: string,
  options: readonly PickOption<T>[],
  selected: T,
  onChoose: (value: T) => void,
): HTMLElement {
  const items = options.map((option) => {
    const item = element('button', 'pick-list__item', [
      element('strong', 'pick-list__title', [option.title]),
      ...option.details.map((detail) => element('small', 'pick-list__detail', [detail])),
    ]);
    item.type = 'button';
    item.setAttribute('aria-pressed', String(option.value === selected));
    item.addEventListener('click', () => {
      for (const each of items) {
        each.setAttribute('aria-pressed', String(each === item));
      }
      onChoose(option.value);
    });
    return item;
  });
  const list = element('div', 'pick-list', items);
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', label);
  return list;
}
