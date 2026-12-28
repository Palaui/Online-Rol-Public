const BUSY = '.catalogue, .term-popup, [role="dialog"]';
const SCENE = '.scene, .chapter-end';

function pressable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName))
  );
}

export function watchSceneKeys(root: HTMLElement): void {
  window.addEventListener('keydown', (event) => {
    if (
      event.key !== 'Enter' ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      pressable(event.target) ||
      root.querySelector(BUSY)
    ) {
      return;
    }
    const scene = root.querySelector(SCENE);
    const typing = scene?.querySelector<HTMLElement>('.typed:not(.typed--done)');
    const next = scene?.querySelector<HTMLButtonElement>('.scene__next');
    const pressed = typing ?? (next && !next.disabled ? next : null);
    if (!pressed) {
      return;
    }
    event.preventDefault();
    pressed.click();
  });
}
