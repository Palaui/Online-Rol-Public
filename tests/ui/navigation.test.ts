import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { createBrush } from '../../src/core/map/brush.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { createStore } from '../../src/core/state/store.ts';
import {
  activeTab,
  baseTab,
  goToMapView,
  goToTab,
  localOpen,
  mapViewOf,
  sheetNews,
  tabsFor,
} from '../../src/ui/navigation.ts';

function setUp(profile: GameState['profile']) {
  const store = createStore({ ...sampleCampaign(), profile });
  const brush = createBrush();
  const tab = () => activeTab(store.getState(), brush.get());
  return { store, brush, tab };
}

describe('the bottom navigation (Screens 1.4)', () => {
  it('gives everyone one map tab, and the master the maps', () => {
    const { store } = setUp('master');
    expect(tabsFor(store.getState())).toEqual([
      'sheet',
      'master',
      'map',
      'book',
      'maps',
      'options',
    ]);
    expect(tabsFor({ ...store.getState(), profile: 'player' })).toEqual([
      'sheet',
      'map',
      'book',
      'options',
    ]);
    expect(tabsFor(store.getState(), true)).toEqual([
      'sheet',
      'master',
      'map',
      'book',
      'maps',
      'campaigns',
      'options',
    ]);
    expect(tabsFor({ ...store.getState(), profile: 'player' }, true)).not.toContain('campaigns');
  });

  it('opens the master screen over the map, and the sheet in its place', () => {
    const { store, brush, tab } = setUp('master');
    goToTab(store, brush, 'master');
    expect(tab()).toBe('master');
    expect(baseTab(store.getState(), brush.get())).toBe('map');
    goToTab(store, brush, 'sheet');
    expect(tab()).toBe('sheet');
    expect(brush.get().masterOpen).toBe(false);
    goToTab(store, brush, 'master');
    goToTab(store, brush, 'master');
    expect(tab()).toBe('map');
  });

  it('switches the map between the world and the open exploration, and back to it', () => {
    const { store, brush, tab } = setUp('master');
    expect(localOpen(store.getState())).toBe(false);
    goToMapView(store, brush, 'local');
    expect(mapViewOf(store.getState(), brush.get())).toBe('world');
    store.dispatch({
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: Object.keys(store.getState().characters),
      monsters: [],
      exploring: true,
    });
    expect(localOpen(store.getState())).toBe(true);
    goToMapView(store, brush, 'local');
    expect(store.getState().viewingMap).toBe('map_goat_meadow');
    expect(tab()).toBe('map');
    goToTab(store, brush, 'book');
    goToTab(store, brush, 'map');
    expect(mapViewOf(store.getState(), brush.get())).toBe('local');
    goToMapView(store, brush, 'world');
    expect(store.getState().viewingMap).toBeNull();
    expect(tab()).toBe('map');
    goToTab(store, brush, 'book');
    goToTab(store, brush, 'map');
    expect(mapViewOf(store.getState(), brush.get())).toBe('world');
  });

  it('lets a player switch to the exploration only while one is open, and remembers it', () => {
    const { store, brush } = setUp('player');
    goToMapView(store, brush, 'local');
    expect(mapViewOf(store.getState(), brush.get())).toBe('world');
    const exploring = createStore({
      ...store.getState(),
      fight: {
        map: 'map_goat_meadow',
        round: 1,
        fighters: [],
        surprise: [],
        order: [],
        turn: -1,
        defeated: [],
        exploring: true,
      },
    });
    goToTab(exploring, brush, 'map');
    expect(mapViewOf(exploring.getState(), brush.get())).toBe('local');
  });

  it('moves the master between the map, the book and the maps, the world map by default', () => {
    const { store, brush, tab } = setUp('master');
    expect(tab()).toBe('map');
    goToTab(store, brush, 'map');
    expect(tab()).toBe('map');
    goToTab(store, brush, 'book');
    expect(tab()).toBe('book');
    expect(store.getState().viewingWorld).toBe(false);
    goToTab(store, brush, 'maps');
    store.dispatch({ type: 'viewMap', map: 'map_goat_meadow' });
    expect(tab()).toBe('maps');
  });

  it('opens the sheet over whatever is shown, and closes it back to it', () => {
    const { store, brush, tab } = setUp('master');
    goToTab(store, brush, 'maps');
    store.dispatch({ type: 'viewMap', map: 'map_goat_meadow' });
    goToTab(store, brush, 'sheet');
    expect(tab()).toBe('sheet');
    expect(baseTab(store.getState(), brush.get())).toBe('maps');
    expect(store.getState().viewingMap).toBe('map_goat_meadow');
    goToTab(store, brush, 'sheet');
    expect(tab()).toBe('maps');
    goToTab(store, brush, 'sheet');
    goToTab(store, brush, 'book');
    expect(brush.get().sheetOpen).toBe(false);
    expect(tab()).toBe('book');
  });

  it('takes the master back to the party when the sheet closes on a monster', () => {
    const { store, brush } = setUp('master');
    goToTab(store, brush, 'sheet');
    store.dispatch({ type: 'viewMonster', id: 'monster_grey_wolf' });
    goToTab(store, brush, 'sheet');
    expect(store.getState().viewingMonster).toBeNull();
  });

  it('moves a player between their own views, the world when there is nothing else', () => {
    const { store, brush, tab } = setUp('player');
    expect(tab()).toBe('map');
    goToTab(store, brush, 'map');
    expect(tab()).toBe('map');
    goToTab(store, brush, 'book');
    expect(tab()).toBe('book');
    goToTab(store, brush, 'options');
    expect(tab()).toBe('options');
    goToTab(store, brush, 'sheet');
    expect(tab()).toBe('sheet');
    expect(baseTab(store.getState(), brush.get())).toBe('options');
  });

  it('opens the options from a map, leaving it', () => {
    const { store, brush, tab } = setUp('master');
    store.dispatch({ type: 'viewMap', map: 'map_goat_meadow' });
    goToTab(store, brush, 'options');
    expect(tab()).toBe('options');
    expect(store.getState().viewingMap).toBeNull();
  });
});

describe('the sheet tab’s news (Screens 1.4)', () => {
  it('tells about found pieces waiting for a character that can take them', () => {
    const base = sampleCampaign();
    const selected = base.characters[base.selected];
    if (!selected) {
      throw new Error('no character');
    }
    const state: GameState = {
      ...base,
      profile: 'player',
      characters: { ...base.characters, [selected.id]: { ...selected, creating: false } },
      spoils: [{ kind: 'gem', gem: 'gem_money_shard' }],
    };
    expect(sheetNews(state)).toBe('tab_news_found');
    expect(sheetNews({ ...state, spoils: [] })).toBeNull();
  });
});
