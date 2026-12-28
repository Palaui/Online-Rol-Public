import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { createBrush } from '../../src/core/map/brush.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { createStore } from '../../src/core/state/store.ts';
import { activeTab, goToTab } from '../../src/ui/navigation.ts';
import { createScreenHistory } from '../../src/ui/screenHistory.ts';

function setUp(profile: GameState['profile']) {
  const store = createStore({ ...sampleCampaign(), profile });
  const brush = createBrush();
  const history = createScreenHistory(store, brush);
  return { store, brush, history, tab: () => activeTab(store.getState(), brush.get()) };
}

describe('going back (Screens 1.4)', () => {
  it('walks back through the book pages and screens one by one', () => {
    const { store, brush, history, tab } = setUp('master');
    expect(history.canGoBack()).toBe(false);
    brush.set({ page: 'book' });
    brush.set({ bookPage: { chapter: 'bestiary', section: null, entry: null } });
    brush.set({
      bookPage: {
        chapter: 'bestiary',
        section: 'family_monster_wolves',
        entry: 'monster_alpha_wolf',
      },
    });
    store.dispatch({ type: 'viewMonster', id: 'monster_alpha_wolf' });
    brush.set({ sheetOpen: true });
    history.back();
    expect(tab()).toBe('book');
    expect(brush.get().bookPage.entry).toBe('monster_alpha_wolf');
    history.back();
    history.back();
    expect(brush.get().bookPage).toEqual({ chapter: 'bestiary', section: null, entry: null });
    history.back();
    history.back();
    expect(tab()).toBe('map');
    expect(store.getState().viewingMonster).toBeNull();
    expect(history.canGoBack()).toBe(false);
  });

  it('comes back from a map to the world it was opened from', () => {
    const { store, history, tab } = setUp('master');
    store.dispatch({ type: 'viewWorld', open: true });
    store.dispatch({ type: 'viewMap', map: 'map_black_spring' });
    expect(tab()).toBe('maps');
    history.back();
    expect(tab()).toBe('map');
  });

  it('forgets everything when a tab is touched or the profile changes', () => {
    const { store, brush, history } = setUp('master');
    brush.set({ page: 'book' });
    goToTab(store, brush, 'map');
    history.clear();
    expect(history.canGoBack()).toBe(false);
    brush.set({ page: 'maps' });
    store.dispatch({ type: 'setProfile', profile: 'player' });
    expect(history.canGoBack()).toBe(false);
  });
});
