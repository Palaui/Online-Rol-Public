import { type TextKey, text } from '../content/text/texts.ts';
import type { Brush, BrushState } from '../core/map/brush.ts';
import type { Seat } from '../core/online/seats.ts';
import { rewardsOf } from '../core/quests/quests.ts';
import type { GameState } from '../core/state/gameState.ts';
import { directs } from '../core/state/playMode.ts';
import type { Store } from '../core/state/store.ts';
import { decisionWaiting } from './decisionEntries.ts';
import { button, element } from './dom.ts';
import { foundWaiting } from './foundSection.ts';
import type { ScreenHistory } from './screenHistory.ts';
import { hasOwnCharacter, waitsToPlay } from './waitingRoom.ts';

const TABS = ['sheet', 'master', 'map', 'book', 'maps', 'campaigns', 'options'] as const;
type Tab = (typeof TABS)[number];
type MapView = BrushState['mapView'];

const TAB_KEYS: Readonly<Record<Tab, TextKey>> = {
  sheet: 'tab_sheet',
  master: 'tab_master',
  map: 'tab_map',
  book: 'tab_book',
  maps: 'tab_maps',
  campaigns: 'tab_campaigns',
  options: 'tab_options',
};

const TAB_MARKS: Readonly<Record<Tab, string>> = {
  sheet: '📜',
  master: '👑',
  map: '🗺',
  book: '📖',
  maps: '🧩',
  campaigns: '🏰',
  options: '⚙',
};

export function tabsFor(state: GameState, campaigns = false): Tab[] {
  return TABS.filter(
    (tab) =>
      ((tab !== 'maps' && tab !== 'master') || state.profile === 'master') &&
      (tab !== 'campaigns' || (campaigns && state.profile === 'master')),
  );
}

export function localOpen(state: GameState): boolean {
  return state.fight !== null && !waitsToPlay(state);
}

export function mapViewOf(state: GameState, brush: BrushState): MapView | null {
  if (state.profile === 'master') {
    if (state.viewingMap !== null) {
      return state.fight?.map === state.viewingMap ? 'local' : null;
    }
    return state.viewingWorld || brush.page === 'sheet' ? 'world' : null;
  }
  if (brush.playerView === 'fight' && localOpen(state)) {
    return 'local';
  }
  if (brush.playerView === 'world') {
    return 'world';
  }
  return brush.page === 'book' || brush.page === 'options' ? null : 'world';
}

export function baseTab(state: GameState, brush: BrushState): Tab {
  if (mapViewOf(state, brush) !== null) {
    return 'map';
  }
  if (state.profile === 'master') {
    return state.viewingMap !== null || brush.page === 'sheet' ? 'maps' : brush.page;
  }
  return brush.page === 'book' || brush.page === 'options' ? brush.page : 'map';
}

export function goToMapView(store: Store, brush: Brush, view: MapView): void {
  const state = store.getState();
  const local = view === 'local' && localOpen(state);
  brush.set({ mapView: view, sheetOpen: false, masterOpen: false });
  if (state.profile !== 'master') {
    brush.set({ playerView: local ? 'fight' : 'world', page: 'sheet' });
    return;
  }
  brush.set({ page: 'sheet' });
  if (local && state.fight) {
    store.dispatch({ type: 'viewMap', map: state.fight.map });
    return;
  }
  store.dispatch({ type: 'viewWorld', open: true });
  if (store.getState().viewingMap !== null) {
    store.dispatch({ type: 'viewMap', map: null });
  }
}

export function activeTab(state: GameState, brush: BrushState): Tab {
  if (brush.masterOpen) {
    return 'master';
  }
  return brush.sheetOpen ? 'sheet' : baseTab(state, brush);
}

function goToMaster(
  store: Store,
  brush: Brush,
  tab: Exclude<Tab, 'map' | 'sheet' | 'master'>,
): void {
  const state = store.getState();
  brush.set({ page: tab, sheetOpen: false, masterOpen: false });
  if (state.viewingWorld) {
    store.dispatch({ type: 'viewWorld', open: false });
  }
  if (store.getState().viewingMap !== null) {
    store.dispatch({ type: 'viewMap', map: null });
  }
}

export function goToTab(store: Store, brush: Brush, tab: Tab): void {
  if (tab === 'master') {
    brush.set({ masterOpen: !brush.get().masterOpen, sheetOpen: false });
    return;
  }
  if (tab === 'sheet') {
    const open = !brush.get().sheetOpen || brush.get().masterOpen;
    if (!open && store.getState().viewingMonster !== null) {
      store.dispatch({ type: 'viewMonster', id: null });
    }
    brush.set({ sheetOpen: open, masterOpen: false });
    return;
  }
  if (tab === 'map') {
    goToMapView(store, brush, brush.get().mapView);
    return;
  }
  if (store.getState().profile === 'master') {
    goToMaster(store, brush, tab);
    return;
  }
  brush.set({
    playerView: 'sheet',
    page: tab === 'maps' || tab === 'campaigns' ? 'sheet' : tab,
    sheetOpen: false,
    masterOpen: false,
  });
}

function rewardWaiting(state: GameState): boolean {
  return state.profile === 'master'
    ? Object.values(state.rewards).some((rewards) => rewards.length > 0)
    : rewardsOf(state, state.selected).length > 0;
}

export function sheetNews(state: GameState, seat?: Seat): TextKey | null {
  if (seat && !hasOwnCharacter(seat, state)) {
    return null;
  }
  if (decisionWaiting(state)) {
    return 'tab_news_decision';
  }
  if (rewardWaiting(state)) {
    return 'tab_news_reward';
  }
  return foundWaiting(state) ? 'tab_news_found' : null;
}

function fightWaiting(state: GameState, brush: BrushState): boolean {
  return (
    state.fight !== null &&
    !state.fight.exploring &&
    localOpen(state) &&
    (brush.sheetOpen || mapViewOf(state, brush) !== 'local')
  );
}

function masterOpens(state: GameState): boolean {
  const here = state.journey.place === null ? undefined : state.places[state.journey.place];
  return !directs(state) && state.fight === null && (here?.maps.length ?? 0) > 0;
}

export function renderMapSwitch(store: Store, brush: Brush): HTMLElement {
  const state = store.getState();
  const view = mapViewOf(state, brush.get());
  const local = localOpen(state);
  const choice = (mine: MapView, label: string, mark: string) => {
    const created = button('map-switch__choice', label, () => goToMapView(store, brush, mine));
    created.append(element('span', 'map-switch__mark', [mark]), element('span', '', [label]));
    created.setAttribute('aria-pressed', String(view === mine));
    return created;
  };
  const place = choice(
    'local',
    text(state.fight?.exploring === false ? 'map_switch_fight' : 'map_switch_explore'),
    state.fight?.exploring === false ? '⚔' : '🧭',
  );
  place.disabled = !local;
  if (!local) {
    place.title = text(masterOpens(state) ? 'place_master_opens' : 'map_switch_none');
  }
  const bar = element('div', 'map-switch', [
    choice('world', text('map_switch_world'), '🌍'),
    place,
  ]);
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', text('tab_map'));
  return bar;
}

export function renderTabBar(store: Store, brush: Brush, history: ScreenHistory): HTMLElement {
  const state = store.getState();
  const current = activeTab(state, brush.get());
  const runsCampaigns = store.lobby !== undefined && store.seat?.role === 'master';
  const news = sheetNews(state, store.seat);
  const tabs = tabsFor(state, runsCampaigns).map((tab) => {
    const label = text(TAB_KEYS[tab]);
    const created = button(`tabbar__tab tabbar__tab--${tab}`, label, () => {
      goToTab(store, brush, tab);
      history.clear();
    });
    created.append(
      element('span', 'tabbar__mark', [TAB_MARKS[tab]]),
      element('span', 'tabbar__label', [label]),
      ...(tab === 'sheet' && news ? [element('span', 'tabbar__news', [text(news)])] : []),
      ...(tab === 'master' && state.journey.waylaid
        ? [element('span', 'tabbar__news tabbar__news--fight', [text('tab_news_road')])]
        : []),
      ...(tab === 'map' && fightWaiting(state, brush.get())
        ? [element('span', 'tabbar__news tabbar__news--fight', [text('tab_news_fight')])]
        : []),
    );
    created.setAttribute('aria-current', String(tab === current));
    return created;
  });
  const back = button('tabbar__back', text('back'), history.back);
  back.textContent = '‹';
  back.disabled = !history.canGoBack();
  const bar = element('nav', 'tabbar', [back, ...tabs]);
  bar.setAttribute('aria-label', text('tabbar_label'));
  return bar;
}
