import type { Facing } from '../core/fight/fight.ts';
import type { Brush } from '../core/map/brush.ts';
import { roams } from '../core/state/roam.ts';
import type { Store } from '../core/state/store.ts';
import { STEP_REPEAT_MILLISECONDS, steerable, stepToward } from './stepping.ts';

interface Steering {
  readonly hold: (facing: Facing | null) => void;
  readonly active: () => boolean;
}

const KEYS: Readonly<Record<string, Facing>> = {
  ArrowUp: 'up',
  ArrowRight: 'right',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  KeyW: 'up',
  KeyD: 'right',
  KeyS: 'down',
  KeyA: 'left',
};

const BUSY = '.catalogue, .term-popup, [role="dialog"]';

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

export function createSteering(root: HTMLElement, store: Store, brush: Brush): Steering {
  let held: Facing | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
  const repeats = () => {
    const state = store.getState();
    return state.fight !== null && roams(state, state.fight);
  };
  const hold = (facing: Facing | null) => {
    if (facing === held) {
      return;
    }
    held = facing;
    stop();
    if (!facing) {
      return;
    }
    const first = stepToward(root, store, brush, facing);
    if (first !== 'moved' && first !== 'blocked') {
      return;
    }
    if (!repeats()) {
      return;
    }
    timer = setInterval(() => {
      const going = held;
      const result =
        going && !root.querySelector(BUSY) ? stepToward(root, store, brush, going) : 'none';
      if (result !== 'moved' && result !== 'blocked') {
        stop();
      }
    }, STEP_REPEAT_MILLISECONDS);
  };
  const pressed: Facing[] = [];
  window.addEventListener('keydown', (event) => {
    const facing = KEYS[event.code];
    if (
      !facing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      typing(event.target) ||
      root.querySelector(BUSY) ||
      !steerable(store, brush)
    ) {
      return;
    }
    event.preventDefault();
    if (event.repeat) {
      return;
    }
    pressed.push(facing);
    held = null;
    hold(facing);
  });
  window.addEventListener('keyup', (event) => {
    const facing = KEYS[event.code];
    if (!facing) {
      return;
    }
    const at = pressed.lastIndexOf(facing);
    if (at >= 0) {
      pressed.splice(at, 1);
    }
    const next = pressed.at(-1) ?? null;
    if (next !== held) {
      hold(next);
    }
  });
  window.addEventListener('blur', () => {
    pressed.length = 0;
    hold(null);
  });
  return { hold, active: () => steerable(store, brush) };
}
