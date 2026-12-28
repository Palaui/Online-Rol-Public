import { text } from '../content/text/texts.ts';
import { element } from './dom.ts';

const PHONE_SHORT_SIDE = 600;

interface Handset {
  readonly touch: boolean;
  readonly width: number;
  readonly height: number;
  readonly sideways: boolean;
}

export function asksToTurnUpright(handset: Handset): boolean {
  const phone = handset.touch && Math.min(handset.width, handset.height) < PHONE_SHORT_SIDE;
  return phone && handset.sideways;
}

export function uprightGate(): HTMLElement {
  const touch = window.matchMedia('(pointer: coarse)');
  const sideways = window.matchMedia('(orientation: landscape)');
  const gate = element('div', 'upright-gate', [
    element('div', 'upright-gate__card', [
      element('p', 'upright-gate__mark', ['📱↻']),
      element('h2', '', [text('upright_title')]),
      element('p', 'field__hint', [text('upright_hint')]),
    ]),
  ]);
  const refresh = () => {
    gate.hidden = !asksToTurnUpright({
      touch: touch.matches,
      width: window.screen.width,
      height: window.screen.height,
      sideways: sideways.matches,
    });
  };
  sideways.addEventListener('change', refresh);
  refresh();
  return gate;
}
