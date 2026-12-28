import type { Roll } from '../core/dice/dice.ts';
import type { Store } from '../core/state/store.ts';

const LONGEST_WAIT_MILLISECONDS = 10_000;

export function whenRolled(store: Store, at: number, act: (roll: Roll) => void): void {
  const find = () => store.getState().rolls.find((roll) => roll.at === at);
  const now = find();
  if (now) {
    act(now);
    return;
  }
  const stop = store.subscribe(() => {
    const rolled = find();
    if (rolled) {
      stop();
      window.clearTimeout(giveUp);
      act(rolled);
    }
  });
  const giveUp = window.setTimeout(stop, LONGEST_WAIT_MILLISECONDS);
}
