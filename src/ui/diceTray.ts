import { criticalOf, type Roll, shownTotal } from '../core/dice/dice.ts';
import type { Store } from '../core/state/store.ts';
import { element } from './dom.ts';
import { rollText } from './rollText.ts';

const TUMBLE_MILLISECONDS = 750;
const SPIN_EVERY_MILLISECONDS = 70;
const SHOWN_MILLISECONDS = 3200;
const FADE_MILLISECONDS = 400;
const MOST_DICE_SHOWN = 4;
const MOST_CARDS = 3;
const FRESH_MILLISECONDS = 60_000;
const SVG = 'http://www.w3.org/2000/svg';

const SHAPES: Readonly<Record<number, string>> = {
  4: '50,6 94,88 6,88',
  6: '12,12 88,12 88,88 12,88',
  8: '50,4 94,50 50,96 6,50',
  10: '50,4 92,40 76,92 24,92 8,40',
  12: '50,4 90,30 90,72 50,96 10,72 10,30',
  20: '50,3 92,27 92,73 50,97 8,73 8,27',
};

function shapeFor(sides: number): string {
  return SHAPES[sides] ?? SHAPES[20] ?? '';
}

function dieFace(sides: number): { readonly die: SVGSVGElement; readonly number: SVGTextElement } {
  const die = document.createElementNS(SVG, 'svg');
  die.setAttribute('viewBox', '0 0 100 100');
  die.setAttribute('class', 'dice-tray__die');
  die.setAttribute('aria-hidden', 'true');
  const body = document.createElementNS(SVG, 'polygon');
  body.setAttribute('points', shapeFor(sides));
  body.setAttribute('class', 'dice-tray__body');
  const number = document.createElementNS(SVG, 'text');
  number.setAttribute('x', '50');
  number.setAttribute('y', sides === 4 ? '70' : '62');
  number.setAttribute('text-anchor', 'middle');
  number.setAttribute('class', 'dice-tray__number');
  die.append(body, number);
  return { die, number };
}

function stillMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function rollCard(roll: Roll): HTMLElement {
  const faces = roll.faces.slice(0, MOST_DICE_SHOWN);
  const dice = faces.map(() => dieFace(roll.spec.sides));
  const total = element('strong', 'dice-tray__total', ['…']);
  const caption = [roll.who, roll.reason].filter(Boolean).join(' · ');
  const card = element('div', 'dice-tray__card', [
    element(
      'div',
      'dice-tray__dice',
      dice.map((each) => each.die),
    ),
    element('div', 'dice-tray__text', [
      total,
      element('small', '', [caption]),
      element('small', 'dice-tray__breakdown', [rollText(roll)]),
    ]),
  ]);
  card.setAttribute('role', 'status');
  const settle = () => {
    dice.forEach((each, index) => {
      const face = faces[index] ?? 1;
      each.number.textContent = String(face);
      const critical = criticalOf(roll, face);
      each.die.classList.remove('dice-tray__die--tumbling');
      if (critical) {
        each.die.classList.add(`dice-tray__die--${critical}`);
      }
    });
    total.textContent = String(shownTotal(roll));
  };
  if (stillMotion()) {
    settle();
    return card;
  }
  for (const each of dice) {
    each.die.classList.add('dice-tray__die--tumbling');
  }
  const spin = window.setInterval(() => {
    for (const each of dice) {
      each.number.textContent = String(1 + Math.floor(Math.random() * roll.spec.sides));
    }
  }, SPIN_EVERY_MILLISECONDS);
  window.setTimeout(() => {
    window.clearInterval(spin);
    settle();
  }, TUMBLE_MILLISECONDS);
  return card;
}

const keyOf = (roll: Roll) => `${roll.at}|${roll.who}|${roll.reason}|${roll.faces.join(',')}`;

export function newRolls(before: readonly Roll[], after: readonly Roll[], now: number): Roll[] {
  if (after === before) {
    return [];
  }
  const known = new Set(before.map(keyOf));
  return after.filter((roll) => !known.has(keyOf(roll)) && now - roll.at <= FRESH_MILLISECONDS);
}

export function watchDiceTray(root: HTMLElement, store: Store): void {
  const tray = element('div', 'dice-tray');
  root.append(tray);
  let rolls = store.getState().rolls;
  store.subscribe((state) => {
    const fresh = newRolls(rolls, state.rolls, Date.now())
      .filter((roll) => state.profile === 'master' || !roll.unseen)
      .slice(-MOST_CARDS);
    rolls = state.rolls;
    for (const roll of fresh) {
      const card = rollCard(roll);
      tray.append(card);
      while (tray.children.length > MOST_CARDS) {
        tray.firstElementChild?.remove();
      }
      window.setTimeout(() => {
        card.classList.add('dice-tray__card--fading');
        window.setTimeout(() => card.remove(), FADE_MILLISECONDS);
      }, TUMBLE_MILLISECONDS + SHOWN_MILLISECONDS);
    }
  });
}
