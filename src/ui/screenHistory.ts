import type { BookPage, Brush, BrushState } from '../core/map/brush.ts';
import type { GameState, Profile } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';

const MOST_SCREENS = 50;

interface Screen {
  readonly profile: Profile;
  readonly viewingMap: string | null;
  readonly viewingWorld: boolean;
  readonly viewingMonster: string | null;
  readonly playerView: BrushState['playerView'];
  readonly sheetOpen: boolean;
  readonly masterOpen: boolean;
  readonly page: BrushState['page'];
  readonly bookPage: BookPage;
}

export interface ScreenHistory {
  readonly canGoBack: () => boolean;
  readonly back: () => void;
  readonly clear: () => void;
}

function screenOf(state: GameState, brush: BrushState): Screen {
  return {
    profile: state.profile,
    viewingMap: state.viewingMap,
    viewingWorld: state.viewingWorld,
    viewingMonster: state.viewingMonster,
    playerView: brush.playerView,
    sheetOpen: brush.sheetOpen,
    masterOpen: brush.masterOpen,
    page: brush.page,
    bookPage: brush.bookPage,
  };
}

function sameScreen(a: Screen, b: Screen): boolean {
  return (
    a.profile === b.profile &&
    a.viewingMap === b.viewingMap &&
    a.viewingWorld === b.viewingWorld &&
    a.viewingMonster === b.viewingMonster &&
    a.playerView === b.playerView &&
    a.sheetOpen === b.sheetOpen &&
    a.masterOpen === b.masterOpen &&
    a.page === b.page &&
    a.bookPage.chapter === b.bookPage.chapter &&
    a.bookPage.section === b.bookPage.section &&
    a.bookPage.entry === b.bookPage.entry
  );
}

function restore(store: Store, brush: Brush, screen: Screen): void {
  brush.set({
    playerView: screen.playerView,
    sheetOpen: screen.sheetOpen,
    masterOpen: screen.masterOpen,
    page: screen.page,
    bookPage: screen.bookPage,
  });
  if (screen.profile !== 'master') {
    return;
  }
  const state = store.getState();
  if (state.viewingMonster !== screen.viewingMonster) {
    store.dispatch({ type: 'viewMonster', id: screen.viewingMonster });
  }
  if (state.viewingWorld !== screen.viewingWorld) {
    store.dispatch({ type: 'viewWorld', open: screen.viewingWorld });
  }
  if (store.getState().viewingMap !== screen.viewingMap) {
    store.dispatch({ type: 'viewMap', map: screen.viewingMap });
  }
}

export function createScreenHistory(store: Store, brush: Brush): ScreenHistory {
  const stack: Screen[] = [];
  let shown = screenOf(store.getState(), brush.get());
  let quiet = false;
  const watch = () => {
    const now = screenOf(store.getState(), brush.get());
    if (sameScreen(now, shown)) {
      return;
    }
    if (now.profile !== shown.profile) {
      stack.length = 0;
    } else if (!quiet) {
      stack.push(shown);
      if (stack.length > MOST_SCREENS) {
        stack.shift();
      }
    }
    shown = now;
  };
  store.subscribe(watch);
  brush.subscribe(watch);
  const silently = (change: () => void) => {
    quiet = true;
    try {
      change();
    } finally {
      quiet = false;
    }
    watch();
  };
  return {
    canGoBack: () => stack.length > 0,
    back: () => {
      const previous = stack.pop();
      if (previous) {
        silently(() => restore(store, brush, previous));
      }
    },
    clear: () => {
      stack.length = 0;
    },
  };
}
