import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import { button, element, textButton } from './dom.ts';

const CAMERA_SVG =
  '<svg class="photo-enter__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5 9.8 3.8h4.4l1.3 1.7H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2z" fill="#cfd3dc"/><circle cx="12" cy="12.5" r="4.2" fill="#2a2f3d"/><circle cx="12" cy="12.5" r="2.6" fill="#6f8fb8"/><circle cx="17.6" cy="8.4" r="0.9" fill="#2a2f3d"/></svg>';

export function photoButton(brush: Brush): HTMLElement {
  const enter = button('round-button photo-enter', text('photo_mode'), () =>
    brush.set({ photoMode: true }),
  );
  enter.innerHTML = CAMERA_SVG;
  enter.title = text('photo_mode');
  return enter;
}

export function watchPhotoMode(root: HTMLElement, brush: Brush, shoot: () => void): void {
  const leave = () => brush.set({ photoMode: false });
  const take = textButton(
    'text-button text-button--primary photo-bar__button',
    `📷 ${text('photo_take')}`,
    shoot,
  );
  const back = textButton('text-button photo-bar__button', `✕ ${text('photo_leave')}`, leave);
  const bar = element('div', 'photo-bar', [take, back]);
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', text('photo_mode'));
  root.append(bar);
  const render = () => {
    const on = brush.get().photoMode;
    document.body.classList.toggle('photo-mode', on);
    bar.hidden = !on;
  };
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && brush.get().photoMode) {
      event.stopPropagation();
      leave();
    }
  });
  brush.subscribe(render);
  render();
}
