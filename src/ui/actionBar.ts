import { text } from '../content/text/texts.ts';
import { characterStats } from '../core/character/stats.ts';
import { armedChoice, choiceAllowed, wantedChoice } from '../core/fight/armed.ts';
import { attackPower, skillAmount } from '../core/fight/attack.ts';
import {
  type AttackChoice,
  attackChoicesOf,
  choiceKey,
  roundsToWait,
  type Weaponry,
  weaponryOf,
} from '../core/fight/attackChoices.ts';
import type { Fight, Fighter } from '../core/fight/fight.ts';
import { usesLeft } from '../core/fight/uses.ts';
import type { SkillEffect } from '../core/gems/gems.ts';
import type { Brush } from '../core/map/brush.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import { button, element } from './dom.ts';
import { skillLines } from './piecePresenter.ts';

const HOLD_MILLISECONDS = 450;

const ICONS: Readonly<Partial<Record<SkillEffect, string>>> = {
  heal: '✚',
  restore: '✚',
  revive: '✚',
  camp: '✚',
  dash: '👣',
  jump: '👣',
  teleport: '👣',
  warp: '👣',
  push: '💥',
  pull: '💥',
  charge: '💥',
  mark: '✦',
  flare: '✦',
  taunt: '✦',
  swap: '✦',
  throw: '🪃',
  recall: '🪃',
};

export interface Action {
  readonly key: string;
  readonly choice: AttackChoice;
  readonly icon: string;
  readonly name: string;
  readonly uses: { readonly left: number; readonly most: number } | null;
  readonly wait: number;
  readonly reach: number;
  readonly amount: string | null;
  readonly details: readonly string[];
  readonly ready: boolean;
  readonly armed: boolean;
  readonly blocked?: string;
}

export interface ActionGroup {
  readonly name: string;
  readonly actions: readonly Action[];
}

function groupName(state: GameState, being: Character, choice: AttackChoice): string {
  switch (choice.kind) {
    case 'weapon':
      return state.weapons[being.weapons[choice.weapon]?.weapon ?? '']?.name ?? '';
    case 'bank':
      return text('action_group_bank');
    case 'bare':
      return text('fight_bare_hands');
    case 'monster':
      return being.name;
  }
}

function actionName(choice: AttackChoice, weaponry: Weaponry): string {
  if (choice.kind === 'bare') {
    return text('fight_bare_hands');
  }
  return choice.kind === 'weapon' && choice.skill === null ? text('action_plain') : weaponry.name;
}

const LEAST_BLOW = 1;

function amountOf(state: GameState, being: Character, weaponry: Weaponry): string | null {
  const { effect } = weaponry.skill;
  if (effect === 'damage' || effect === 'charge') {
    return text('action_damage', {
      value: Math.max(LEAST_BLOW, attackPower(characterStats(state, being), weaponry)),
    });
  }
  return effect === 'heal' ? text('action_heal', { value: skillAmount(weaponry) }) : null;
}

export function reachOf(weaponry: Weaponry): number {
  const { area, size, effect, distance } = weaponry.skill;
  if (effect === 'charge') {
    return distance;
  }
  return area === 'around' || area === 'line' ? size : weaponry.range;
}

export function actionGroups(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  being: Character,
  armed: AttackChoice | null,
): ActionGroup[] {
  const groups: { name: string; actions: Action[] }[] = [];
  for (const choice of attackChoicesOf(state, being)) {
    const weaponry = weaponryOf(state, being, choice);
    if (!weaponry || !choiceAllowed(fight, fighter, choice, weaponry)) {
      continue;
    }
    const left = usesLeft(state, fighter, weaponry);
    const wait = roundsToWait(fight, fighter, weaponry);
    const key = choiceKey(choice);
    const blocked =
      weaponry.skill.effect === 'charge' && fighter.moved !== 0 && !fight.exploring
        ? text('action_charge_moved')
        : undefined;
    const action: Action = {
      key,
      choice,
      icon: ICONS[weaponry.skill.effect] ?? (weaponry.ranged ? '🏹' : '⚔'),
      name: actionName(choice, weaponry),
      uses: left === null ? null : { left, most: weaponry.skill.uses },
      wait,
      reach: reachOf(weaponry),
      amount: amountOf(state, being, weaponry),
      details: skillLines(weaponry),
      ready: wait === 0 && left !== 0 && blocked === undefined,
      armed: armed !== null && choiceKey(armed) === key,
      ...(blocked ? { blocked } : {}),
    };
    const name = groupName(state, being, choice);
    const group = groups.find((each) => each.name === name);
    if (group) {
      group.actions.push(action);
    } else {
      groups.push({ name, actions: [action] });
    }
  }
  return groups;
}

function usesText(action: Action): string {
  if (action.blocked) {
    return action.blocked;
  }
  if (action.wait > 0) {
    return text('action_wait', { value: action.wait });
  }
  if (!action.uses) {
    return '';
  }
  return `${'●'.repeat(action.uses.left)}${'○'.repeat(action.uses.most - action.uses.left)}`;
}

export function actionMeta(action: Action): string {
  return [
    usesText(action),
    text('action_reach', { value: action.reach }),
    ...(action.amount ? [action.amount] : []),
  ]
    .filter((part) => part !== '')
    .join(' · ');
}

let folded = false;

export function actionBar(
  state: GameState,
  brush: Brush,
  fight: Fight,
  fighter: Fighter,
  being: Character,
): HTMLElement | null {
  const armed = armedChoice(state, fight, fighter, being, wantedChoice(brush.get(), fighter));
  const groups = actionGroups(state, fight, fighter, being, armed);
  if (groups.length === 0) {
    return null;
  }
  const card = element('div', 'action-bar__card');
  card.hidden = true;
  const show = (group: ActionGroup, action: Action) => {
    card.replaceChildren(
      element('strong', '', [`${action.icon} ${action.name}`]),
      element('small', '', [group.name]),
      element('p', '', [action.details.join(' · ')]),
    );
    card.hidden = false;
  };
  const hide = () => {
    card.hidden = true;
  };
  const rows = groups.map((group) =>
    element('div', 'action-bar__group', [
      element('span', 'action-bar__weapon', [group.name]),
      element(
        'div',
        'action-bar__actions',
        group.actions.map((action) => {
          let held: number | undefined;
          let shownByHold = false;
          const chosen = button(
            `action${action.armed ? ' action--armed' : ''}`,
            `${action.name} · ${actionMeta(action)}`,
            () => {
              if (shownByHold) {
                shownByHold = false;
                return;
              }
              brush.set({ attackChoice: action.choice, armedFor: fighter.id });
            },
          );
          chosen.replaceChildren(
            element('span', 'action__name', [`${action.icon} ${action.name}`]),
            element('span', 'action__meta', [actionMeta(action)]),
          );
          chosen.setAttribute('aria-pressed', String(action.armed));
          chosen.disabled = !action.ready;
          chosen.addEventListener('mouseenter', () => show(group, action));
          chosen.addEventListener('mouseleave', hide);
          chosen.addEventListener('pointerdown', (event) => {
            if (event.pointerType === 'mouse') {
              return;
            }
            held = window.setTimeout(() => {
              shownByHold = true;
              show(group, action);
            }, HOLD_MILLISECONDS);
          });
          const release = () => {
            window.clearTimeout(held);
            if (shownByHold) {
              window.setTimeout(hide, HOLD_MILLISECONDS * 4);
            }
          };
          chosen.addEventListener('pointerup', release);
          chosen.addEventListener('pointercancel', release);
          return chosen;
        }),
      ),
    ]),
  );
  const fold = button('action-bar__fold', text(folded ? 'action_unfold' : 'action_fold'), () => {
    folded = !folded;
    bar.classList.toggle('action-bar--folded', folded);
    fold.textContent = folded ? '▸' : '▾';
    fold.setAttribute('aria-label', text(folded ? 'action_unfold' : 'action_fold'));
  });
  fold.textContent = folded ? '▸' : '▾';
  const bar = element('div', `action-bar${folded ? ' action-bar--folded' : ''}`, [
    card,
    fold,
    element('div', 'action-bar__groups', rows),
  ]);
  return bar;
}
