import { restoreState, serializeState } from '../core/save/save.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import type { KeyValueStorage } from '../platform/storage.ts';

const SAVE_KEY = 'online-rol.save';

export function loadSavedGame(storage: KeyValueStorage): GameState | null {
  const text = storage.read(SAVE_KEY);
  return text === null ? null : restoreState(text);
}

const SAVE_DELAY = 1500;

type Later = (run: () => void) => void;

const afterDelay: Later = (run) => {
  setTimeout(run, SAVE_DELAY);
};

interface Autosave {
  failing(): boolean;
  flush(): void;
}

export function attachAutosave(
  store: Store,
  storage: KeyValueStorage,
  later: Later = afterDelay,
): Autosave {
  let failing = false;
  let waiting = false;
  const flush = () => {
    if (!waiting) {
      return;
    }
    waiting = false;
    failing = !storage.write(SAVE_KEY, serializeState(store.getState()));
  };
  store.subscribe(() => {
    if (waiting) {
      return;
    }
    waiting = true;
    later(flush);
  });
  return { failing: () => failing, flush };
}
