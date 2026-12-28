import { text } from '../content/text/texts.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, closeButton, element, textButton } from './dom.ts';

export interface DetailRow {
  readonly id: string;
  readonly icon: string;
  readonly tint?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly aside?: string;
  readonly asideClass?: string;
  readonly mark?: string;
  readonly dim?: boolean;
  readonly detail: () => readonly HTMLElement[];
}

export interface DetailTab {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
}

interface DetailView {
  readonly title: string;
  readonly head?: readonly HTMLElement[];
  readonly tabs?: readonly DetailTab[];
  readonly filters?: readonly DetailTab[];
  readonly rows: readonly DetailRow[];
  readonly empty: string;
}

interface DetailControls {
  readonly tab: string;
  readonly filter: string;
  readonly close: () => void;
  readonly back: () => void;
}

export const ALL_FILTER = 'all';
const WIDE = '(min-width: 900px)';

function wide(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(WIDE).matches;
}

function iconBox(row: Pick<DetailRow, 'icon' | 'tint'>, className: string): HTMLElement {
  const box = element('span', className);
  box.innerHTML = row.icon;
  if (row.tint) {
    box.style.setProperty('--tint', row.tint);
  }
  return box;
}

function chips(
  className: string,
  options: readonly DetailTab[],
  chosen: string,
  pick: (id: string) => void,
): HTMLElement {
  return element(
    'div',
    className,
    options.map((option) => {
      const chip = button(`${className}-item`, option.label, () => pick(option.id));
      chip.textContent =
        option.count === undefined ? option.label : `${option.label} · ${option.count}`;
      chip.setAttribute('aria-pressed', String(option.id === chosen));
      return chip;
    }),
  );
}

function rowButton(row: DetailRow, chosen: boolean, open: () => void): HTMLElement {
  const item = button(
    `ld__row${chosen ? ' ld__row--chosen' : ''}${row.dim ? ' ld__row--dim' : ''}`,
    row.title,
    open,
  );
  item.replaceChildren(
    iconBox(row, 'ld__icon'),
    element('span', 'ld__text', [
      element('strong', 'ld__title', [row.title]),
      ...(row.subtitle ? [element('small', 'ld__subtitle', [row.subtitle])] : []),
    ]),
    ...(row.aside || row.mark
      ? [
          element('span', `ld__aside ${row.asideClass ?? ''}`.trim(), [
            ...(row.mark ? [element('span', 'ld__mark', [row.mark])] : []),
            ...(row.aside ? [row.aside] : []),
          ]),
        ]
      : []),
  );
  if (row.tint) {
    item.style.setProperty('--tint', row.tint);
  }
  return item;
}

export function detailHero(
  row: Pick<DetailRow, 'icon' | 'tint' | 'title'>,
  subtitle: string,
  big?: string,
): HTMLElement {
  return element('header', 'ld__hero', [
    big ? element('span', 'ld__big', [big]) : iconBox(row, 'ld__hero-icon'),
    element('div', 'ld__hero-text', [
      element('strong', 'ld__hero-title', [row.title]),
      ...(subtitle ? [element('p', 'ld__hero-sub', [subtitle])] : []),
    ]),
  ]);
}

export function detailSection(
  title: string,
  content: readonly (HTMLElement | string)[],
): HTMLElement {
  return element('section', 'ld__section', [
    element('h4', 'ld__section-title', [title]),
    ...content,
  ]);
}

export function detailActions(actions: readonly HTMLElement[], note = ''): HTMLElement {
  return element('footer', 'ld__actions', [
    ...(note ? [element('p', 'ld__note', [note])] : []),
    ...actions,
  ]);
}

export function openListDetail(
  root: HTMLElement,
  store: Store,
  className: string,
  build: (state: GameState, controls: DetailControls) => DetailView | null,
): void {
  const overlay = element('div', 'catalogue ld-overlay');
  const title = element('h2', 'ld__heading');
  const head = element('div', 'ld__head');
  const tabs = element('div', 'ld__bar');
  const list = element('div', 'ld__list');
  const detail = element('div', 'ld__detail');
  const panel = element('div', `catalogue__panel ld ${className}`.trim());
  let tab = '';
  let filter = ALL_FILTER;
  let chosen: string | null = null;
  let reading = false;
  let stop = () => {};
  const close = () => {
    stop();
    overlay.remove();
  };
  const back = () => {
    reading = false;
    render();
  };
  panel.append(
    element('header', 'catalogue__header ld__top', [title, closeButton(text('close'), close)]),
    head,
    tabs,
    element('div', 'ld__body', [list, detail]),
  );
  overlay.append(panel);
  const render = () => {
    const view = build(store.getState(), { tab, filter, close, back });
    if (!view) {
      close();
      return;
    }
    if (view.tabs && !view.tabs.some((each) => each.id === tab)) {
      tab = view.tabs[0]?.id ?? '';
      render();
      return;
    }
    if (view.filters && !view.filters.some((each) => each.id === filter)) {
      filter = ALL_FILTER;
    }
    title.textContent = view.title;
    head.replaceChildren(...(view.head ?? []));
    tabs.replaceChildren(
      ...(view.tabs && view.tabs.length > 1
        ? [
            chips('ld__tabs', view.tabs, tab, (id) => {
              tab = id;
              filter = ALL_FILTER;
              chosen = null;
              reading = false;
              render();
            }),
          ]
        : []),
      ...(view.filters && view.filters.length > 2
        ? [
            chips('ld__filters', view.filters, filter, (id) => {
              filter = id;
              chosen = null;
              render();
            }),
          ]
        : []),
    );
    const shown = view.rows;
    if (!shown.some((row) => row.id === chosen)) {
      chosen = wide() ? (shown[0]?.id ?? null) : null;
      reading = reading && chosen !== null;
    }
    const open = shown.find((row) => row.id === chosen);
    list.replaceChildren(
      ...(shown.length === 0
        ? [element('p', 'ld__empty', [view.empty])]
        : shown.map((row) =>
            rowButton(row, row.id === chosen, () => {
              chosen = row.id;
              reading = true;
              render();
              detail.scrollTop = 0;
            }),
          )),
    );
    detail.replaceChildren(
      ...(open
        ? [textButton('text-button ld__back', text('dialogue_back'), back), ...open.detail()]
        : [element('p', 'ld__empty', [text('detail_pick')])]),
    );
    panel.classList.toggle('ld--reading', reading && open !== undefined);
  };
  stop = store.subscribe(render);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
  render();
}
