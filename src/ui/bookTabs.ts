import { text } from '../content/text/texts.ts';
import type { BookChapter, Brush } from '../core/map/brush.ts';
import { button, element } from './dom.ts';

export const ALL_TAB = 'all';

export interface BookTab {
  readonly id: string;
  readonly label: string;
  readonly count: number;
}

export function chosenTab(brush: Brush, chapter: BookChapter, tabs: readonly BookTab[]): string {
  const wanted = brush.get().bookTabs[chapter];
  return tabs.some((tab) => tab.id === wanted) ? (wanted ?? ALL_TAB) : ALL_TAB;
}

export function inTab(chosen: string, id: string): boolean {
  return chosen === ALL_TAB || chosen === id;
}

export function bookTabBar(
  brush: Brush,
  chapter: BookChapter,
  tabs: readonly BookTab[],
): HTMLElement[] {
  const shown = tabs.filter((tab) => tab.count > 0);
  if (shown.length === 0) {
    return [];
  }
  const chosen = chosenTab(brush, chapter, shown);
  const total = shown.reduce((sum, tab) => sum + tab.count, 0);
  const pick = (id: string) => brush.set({ bookTabs: { ...brush.get().bookTabs, [chapter]: id } });
  const chip = (id: string, label: string, count: number) => {
    const tab = button(
      'book-tabs__tab',
      text('book_tab_count', { name: label, value: count }),
      () => pick(id),
    );
    tab.replaceChildren(label, element('small', 'book-tabs__count', [String(count)]));
    tab.setAttribute('aria-pressed', String(id === chosen));
    return tab;
  };
  const bar = element('div', 'book-tabs', [
    chip(ALL_TAB, text('book_tab_all'), total),
    ...shown.map((tab) => chip(tab.id, tab.label, tab.count)),
  ]);
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', text('book_tabs'));
  return [bar];
}
