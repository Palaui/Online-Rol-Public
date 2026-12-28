import { describe, expect, it } from 'vitest';
import { attachAutosave, loadSavedGame } from '../../src/app/autosave.ts';
import { createStore } from '../../src/core/state/store.ts';
import { createMemoryStorage } from '../../src/platform/storage.ts';
import { slot, testCampaign } from '../core/state/testCampaign.ts';

function manualLater() {
  const queue: (() => void)[] = [];
  return {
    later: (run: () => void) => {
      queue.push(run);
    },
    runAll: () => {
      for (const run of queue.splice(0)) {
        run();
      }
    },
  };
}

describe('autosave (Platforms 4.1)', () => {
  it('saves shortly after a change and loads it back', () => {
    const storage = createMemoryStorage();
    const store = createStore(testCampaign());
    const clock = manualLater();
    attachAutosave(store, storage, clock.later);
    store.dispatch({ type: 'touchSlot', slot: slot('bank', 0) });
    expect(loadSavedGame(storage)).toBeNull();
    clock.runAll();
    expect(loadSavedGame(storage)).toEqual(store.getState());
  });

  it('writes once for a burst of changes, and right away when flushed', () => {
    const storage = createMemoryStorage();
    let writes = 0;
    const counting = {
      ...storage,
      write: (key: string, value: string) => {
        writes += 1;
        return storage.write(key, value);
      },
    };
    const store = createStore(testCampaign());
    const clock = manualLater();
    const autosave = attachAutosave(store, counting, clock.later);
    store.dispatch({ type: 'touchSlot', slot: slot('bank', 0) });
    store.dispatch({ type: 'touchSlot', slot: slot('bank', 0) });
    store.dispatch({ type: 'touchSlot', slot: slot('bank', 0) });
    autosave.flush();
    expect(writes).toBe(1);
    expect(loadSavedGame(storage)).toEqual(store.getState());
    clock.runAll();
    expect(writes).toBe(1);
  });

  it('tells while saving fails, and when it works again', () => {
    const storage = createMemoryStorage();
    let full = true;
    const fussy = {
      ...storage,
      write: (key: string, value: string) => !full && storage.write(key, value),
    };
    const store = createStore(testCampaign());
    const clock = manualLater();
    const autosave = attachAutosave(store, fussy, clock.later);
    store.dispatch({ type: 'touchSlot', slot: slot('bank', 0) });
    clock.runAll();
    expect(autosave.failing()).toBe(true);
    full = false;
    store.dispatch({ type: 'touchSlot', slot: slot('bank', 0) });
    clock.runAll();
    expect(autosave.failing()).toBe(false);
  });
});
