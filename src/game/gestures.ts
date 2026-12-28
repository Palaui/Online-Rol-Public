import Phaser from 'phaser';
import { liveDistance, staleIdentifiers, touchesOf } from './touchSpots.ts';

export const WHEEL_STEP = 1.15;
export const TAP_SLOP = 8;

export function pinchDistance(
  input: Phaser.Input.InputPlugin,
  pointer: Phaser.Input.Pointer,
): number | null {
  const touches = touchesOf(pointer.event);
  return touches ? liveDistance(touches, input.manager.canvas) : null;
}

export function forgetStalePointers(
  input: Phaser.Input.InputPlugin,
  pointer: Phaser.Input.Pointer,
): void {
  const touches = touchesOf(pointer.event);
  if (!touches) {
    return;
  }
  const others = input.manager.pointers.filter(
    (each) => each !== pointer && each.isDown && each.id !== 0,
  );
  const stale = new Set(staleIdentifiers(others, touches));
  for (const each of others) {
    if (stale.has(each.identifier)) {
      each.reset();
    }
  }
  const mouse = input.manager.pointers[0];
  if (mouse?.isDown && mouse !== pointer) {
    mouse.reset();
  }
}

export function onGestureEnd(scene: Phaser.Scene, end: () => void): void {
  const hidden = () => {
    if (document.visibilityState !== 'visible') {
      end();
    }
  };
  scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, end);
  scene.input.on(Phaser.Input.Events.GAME_OUT, end);
  window.addEventListener('blur', end);
  document.addEventListener('visibilitychange', hidden);
  scene.events.once(Phaser.Scenes.Events.DESTROY, () => {
    window.removeEventListener('blur', end);
    document.removeEventListener('visibilitychange', hidden);
  });
}
