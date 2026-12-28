import { text } from '../content/text/texts.ts';
import { clockText } from '../content/text/timeText.ts';
import type { LogEntry } from '../core/log/gameLog.ts';
import { type LogFilter, logFiltersFor, matchesLogFilter } from '../core/log/logFilters.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, closeButton, element } from './dom.ts';
import { describePiece } from './piecePresenter.ts';
import { factionName, standingName } from './reputationText.ts';
import { secretName } from './tileInfo.ts';
import { stockName } from './vendorEditor.ts';

export function logText(state: GameState, entry: LogEntry): string {
  const pieces = (entry.pieces ?? []).map((piece) => describePiece(state, piece)?.name ?? '?');
  const thing = entry.stock ? stockName(state, entry.stock) : pieces.join(', ');
  const { faction, standing, map, secret } = entry.params;
  const found =
    typeof map === 'string' && typeof secret === 'string'
      ? state.maps[map]?.secrets.find((each) => each.id === secret)
      : undefined;
  return text(`log_${entry.kind}`, {
    ...entry.params,
    thing,
    what: found ? secretName(found) : text('secret_something'),
    ...(typeof faction === 'string' ? { group: factionName(faction) } : {}),
    ...(typeof standing === 'string' ? { word: standingName(standing) } : {}),
  });
}

function logLine(state: GameState, entry: LogEntry): HTMLElement {
  return element('li', 'game-log__line', [
    element('span', 'game-log__time', [clockText(entry.time)]),
    element('span', '', [logText(state, entry)]),
  ]);
}

function openGameLog(root: HTMLElement, store: Store): void {
  const overlay = element('div', 'catalogue');
  const list = element('ul', 'game-log');
  const chips = element('div', 'game-log__filters');
  let filter: LogFilter = 'all';
  const close = () => {
    stop();
    overlay.remove();
  };
  const closeIcon = closeButton(text('close'), close);
  overlay.append(
    element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [element('h2', '', [text('log_title')]), closeIcon]),
      chips,
      list,
    ]),
  );
  const render = () => {
    const state = store.getState();
    const master = state.profile === 'master';
    chips.replaceChildren(
      ...logFiltersFor(master).map((each) => {
        const chip = button('game-log__filter', text(`log_filter_${each}`), () => {
          filter = each;
          render();
        });
        chip.textContent = text(`log_filter_${each}`);
        chip.setAttribute('aria-pressed', String(each === filter));
        return chip;
      }),
    );
    const entries = state.log
      .filter((entry) => (master || !entry.secret) && matchesLogFilter(entry, filter))
      .reverse();
    list.replaceChildren(
      ...(entries.length > 0
        ? entries.map((entry) => logLine(state, entry))
        : [element('p', 'field__hint', [text('log_empty')])]),
    );
  };
  const stop = store.subscribe(render);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
  render();
}

export function gameLogButton(root: HTMLElement, store: Store): HTMLButtonElement {
  const open = button('dice-button', text('log_open'), () => openGameLog(root, store));
  open.textContent = '📜';
  return open;
}
