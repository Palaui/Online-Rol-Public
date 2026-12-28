import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import { type MasterDue, masterDue } from '../core/online/machine.ts';
import type { Store } from '../core/state/store.ts';
import { rollInitiative } from './fightActions.ts';
import { closingType, lootName, rollFightLoot } from './fightLoot.ts';

const DIRECTOR_PAUSE_MILLISECONDS = 600;

export function watchDirector(store: Store, brush: Brush): void {
  if (store.seat) {
    return;
  }
  let pending: number | undefined;
  const later = (kind: MasterDue['kind'], run: () => void) => {
    pending = window.setTimeout(() => {
      pending = undefined;
      if (masterDue(store.getState())?.kind === kind) {
        run();
      }
    }, DIRECTOR_PAUSE_MILLISECONDS);
  };
  const close = () => {
    const now = store.getState();
    const { drop, rolls } = rollFightLoot(now);
    brush.set({
      lastAttack:
        drop.length > 0
          ? text('director_loot', { pieces: drop.map((piece) => lootName(now, piece)).join(', ') })
          : text('director_no_loot'),
      ...(closingType(now) === 'endFight' && now.fight?.practice === undefined
        ? { sheetOpen: true }
        : {}),
    });
    store.dispatch({ type: closingType(now), pieces: drop, rolls });
  };
  const check = () => {
    const due = masterDue(store.getState());
    if (!due || pending !== undefined) {
      return;
    }
    switch (due.kind) {
      case 'decision':
        store.dispatch({ type: 'openDecision', decision: due.decision });
        return;
      case 'beginCombat':
        store.dispatch({ type: 'beginCombat' });
        return;
      case 'close':
        later('close', close);
        return;
      case 'initiative':
        later('initiative', () => {
          const fight = store.getState().fight;
          if (fight) {
            rollInitiative(store, fight);
          }
        });
        return;
      default:
        return;
    }
  };
  store.subscribe(check);
  check();
}
