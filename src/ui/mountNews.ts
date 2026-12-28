import { text } from '../content/text/texts.ts';
import type { MountNews } from '../core/mounts/mounts.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { mountIcon, mountSummary } from './mountView.ts';
import { openSheet } from './sheetMenu.ts';

function newsKey(news: MountNews): string {
  return `${news.mount}|${news.from}|${news.to}`;
}

export function mountNewsTitle(news: MountNews): string {
  if (news.from === null) {
    return text('mount_news_new');
  }
  return news.to > news.from ? text('mount_news_better') : text('mount_news_kept');
}

function mountCard(state: GameState, news: MountNews, tier: number, label: string): HTMLElement {
  const mount = state.mounts[news.mount];
  return element('div', 'mount-news__card', [
    element('small', 'field__hint', [label]),
    element('strong', '', mount ? [mountIcon(mount.icon), ` ${mount.name}`] : ['?']),
    element('span', '', [text('mount_news_tier', { tier })]),
    element('span', 'field__hint', [mount ? mountSummary(mount, tier) : '']),
  ]);
}

export function onMountNews(
  store: Store,
  show: (state: GameState, news: MountNews) => void,
): () => void {
  let shown = '';
  const check = (state: GameState) => {
    const news = state.mountNews;
    if (!news || newsKey(news) === shown) {
      return;
    }
    shown = newsKey(news);
    show(state, news);
  };
  const stop = store.subscribe(check);
  check(store.getState());
  return stop;
}

export function watchMountNews(root: HTMLElement, store: Store): void {
  onMountNews(store, (state, news) => {
    const kept = news.from === null ? news.to : Math.max(news.from, news.to);
    let close = () => {};
    close = openSheet(root, mountNewsTitle(news), [
      element('div', 'mount-news', [
        element('div', 'mount-news__cards', [
          ...(news.from === null
            ? []
            : [mountCard(state, news, news.from, text('mount_news_before'))]),
          mountCard(state, news, kept, text('mount_news_now')),
        ]),
        textButton('text-button text-button--primary', text('rest_card_close'), () => {
          store.dispatch({ type: 'mountNewsSeen' });
          close();
        }),
      ]),
    ]);
  });
}
