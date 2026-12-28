import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import { autoDelay, mayGoAlone } from '../core/scenes/sceneAuto.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { textButton } from './dom.ts';
import { previewStore } from './scenePreview.ts';

export function autoButton(brush: Brush, state: GameState): HTMLButtonElement[] {
  if (!mayGoAlone(state)) {
    return [];
  }
  const on = brush.get().sceneAuto;
  const toggle = textButton('text-button', text('scene_auto'), () => {
    brush.set({ sceneAuto: !on });
  });
  toggle.setAttribute('aria-pressed', String(on));
  return [toggle];
}

export function watchSceneAuto(root: HTMLElement, store: Store, brush: Brush): void {
  let key = '';
  let skips = brush.get().stageSkips;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const check = () => {
    const state = previewStore(brush)?.getState() ?? store.getState();
    const run = state.sceneRun;
    const skipped = brush.get().stageSkips !== skips;
    skips = brush.get().stageSkips;
    const now = run && brush.get().sceneAuto && mayGoAlone(state) ? `${run.scene}|${run.step}` : '';
    if (now === key && !skipped) {
      return;
    }
    key = now;
    clearTimeout(timer);
    const delay = now ? autoDelay(state, skipped) : null;
    if (delay === null) {
      return;
    }
    timer = setTimeout(() => {
      root.querySelector<HTMLButtonElement>('.scene__next:not([aria-pressed="true"])')?.click();
    }, delay);
  };
  store.subscribe(check);
  brush.subscribe(check);
}
