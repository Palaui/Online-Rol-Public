import type { SlotArea, SlotRef } from '../core/character/slots.ts';
import type { Action } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import { reduce } from '../core/state/reduce.ts';
import type { Store } from '../core/state/store.ts';
import { element } from './dom.ts';
import { storeSpotOf, stowSteps, takeSteps } from './storeDrops.ts';

const MOUSE_START_DISTANCE = 6;
const HOLD_MILLISECONDS = 300;
const HOLD_SLACK = 10;
const HOLD_BUZZ_MILLISECONDS = 15;

type DropHandler = (from: SlotRef, to: SlotRef) => boolean;

function slotOf(target: HTMLElement): SlotRef | null {
  const [character, area, index, gemIndex] = (target.dataset.slot ?? '').split('|');
  if (!character || !area || index === undefined) {
    return null;
  }
  return {
    character,
    area: area as SlotArea,
    index: Number(index),
    ...(gemIndex ? { gemIndex: Number(gemIndex) } : {}),
  };
}

const DRAGGABLE = '[data-slot], [data-store]';

function slotUnder(x: number, y: number): HTMLElement | null {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>(DRAGGABLE) ?? null;
}

function stepsBetween(state: GameState, source: HTMLElement, target: HTMLElement): Action[] | null {
  const from = slotOf(source);
  const to = slotOf(target);
  const fromStore = storeSpotOf(source);
  const toStore = storeSpotOf(target);
  if (from && to) {
    const move: Action = { type: 'moveSlot', from, to };
    return reduce(state, move) !== state ? [move] : null;
  }
  if (from && toStore) {
    return stowSteps(state, from, toStore);
  }
  return fromStore && to ? takeSteps(state, fromStore, to) : null;
}

export function enableSlotDrag(
  container: HTMLElement,
  store: Store,
  onDrop: DropHandler = () => false,
): void {
  let justDragged = false;
  container.addEventListener(
    'click',
    (event) => {
      if (justDragged) {
        event.preventDefault();
        event.stopPropagation();
        justDragged = false;
      }
    },
    true,
  );
  container.addEventListener('contextmenu', (event) => {
    if ((event.target as Element).closest(DRAGGABLE)) {
      event.preventDefault();
    }
  });
  container.addEventListener('pointerdown', (event) => {
    const source = (event.target as Element).closest<HTMLElement>(DRAGGABLE);
    const from = source && slotOf(source);
    const state = store.getState();
    if (
      !source ||
      (!from && !storeSpotOf(source)) ||
      event.button !== 0 ||
      state.hand !== null ||
      !source.dataset.piece
    ) {
      return;
    }
    const pointer = event.pointerId;
    const start = { x: event.clientX, y: event.clientY };
    const touch = event.pointerType !== 'mouse';
    let ghost: HTMLElement | null = null;
    let over: HTMLElement | null = null;
    let targets: HTMLElement[] = [];
    const holdOff = (blocked: TouchEvent) => blocked.preventDefault();
    const place = (x: number, y: number) => {
      if (ghost) {
        ghost.style.translate = `${x}px ${y}px`;
      }
    };
    const begin = (x: number, y: number) => {
      const now = store.getState();
      if (now.hand !== null) {
        finish();
        return;
      }
      targets = [...container.querySelectorAll<HTMLElement>(DRAGGABLE)].filter(
        (each) => each !== source && stepsBetween(now, source, each) !== null,
      );
      for (const target of targets) {
        target.classList.add('slot--drop');
      }
      source.classList.add('slot--dragging');
      ghost = element('div', 'slot-ghost');
      ghost.innerHTML = source.innerHTML;
      ghost.style.setProperty('--rarity', source.style.getPropertyValue('--rarity'));
      document.body.append(ghost);
      document.addEventListener('touchmove', holdOff, { passive: false });
      place(x, y);
      if (touch) {
        navigator.vibrate?.(HOLD_BUZZ_MILLISECONDS);
      }
    };
    const hold = touch ? window.setTimeout(() => begin(start.x, start.y), HOLD_MILLISECONDS) : 0;
    const move = (moved: PointerEvent) => {
      if (moved.pointerId !== pointer) {
        return;
      }
      const distance = Math.hypot(moved.clientX - start.x, moved.clientY - start.y);
      if (!ghost) {
        if (touch && distance > HOLD_SLACK) {
          finish();
        } else if (!touch && distance >= MOUSE_START_DISTANCE) {
          begin(moved.clientX, moved.clientY);
        }
        return;
      }
      moved.preventDefault();
      place(moved.clientX, moved.clientY);
      const under = slotUnder(moved.clientX, moved.clientY);
      const next = under && targets.includes(under) ? under : null;
      if (next !== over) {
        over?.classList.remove('slot--over');
        next?.classList.add('slot--over');
        over = next;
      }
    };
    const up = (released: PointerEvent) => {
      if (released.pointerId !== pointer) {
        return;
      }
      const under = ghost && slotUnder(released.clientX, released.clientY);
      if (ghost && under !== source) {
        justDragged = true;
        window.setTimeout(() => {
          justDragged = false;
        });
        const to = under ? slotOf(under) : null;
        const handled = from !== null && to !== null && onDrop(from, to);
        const steps =
          !handled && under && targets.includes(under)
            ? stepsBetween(store.getState(), source, under)
            : null;
        for (const step of steps ?? []) {
          store.dispatch(step);
        }
      }
      finish();
    };
    const finish = () => {
      window.clearTimeout(hold);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', finish);
      document.removeEventListener('touchmove', holdOff);
      ghost?.remove();
      ghost = null;
      source.classList.remove('slot--dragging');
      for (const target of targets) {
        target.classList.remove('slot--drop', 'slot--over');
      }
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', finish);
  });
}
