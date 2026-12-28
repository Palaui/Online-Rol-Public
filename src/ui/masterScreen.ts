import { text } from '../content/text/texts.ts';
import { isCreating, isWaiting } from '../core/character/creation.ts';
import { healthOf } from '../core/character/health.ts';
import { characterStats } from '../core/character/stats.ts';
import { currentFighter, isDown, isStunned } from '../core/fight/fight.ts';
import type { Brush } from '../core/map/brush.ts';
import { rewardsOf } from '../core/quests/quests.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { openDicePanel } from './dicePanel.ts';
import { button, element, textButton } from './dom.ts';
import { firstSessionSection } from './firstSessionSection.ts';
import { homeSection } from './homeSection.ts';
import { tokenOf } from './lookPanel.ts';
import { openGive } from './masterGive.ts';
import { notesSection } from './masterNotes.ts';
import { rollsSection } from './masterRolls.ts';
import { renderWaylaid, roadsSection } from './roadCards.ts';
import { veinSection } from './veinCards.ts';
import { weatherSection } from './weatherSection.ts';

function badge(words: string, kind = ''): HTMLElement {
  return element('span', `master-card__badge${kind ? ` master-card__badge--${kind}` : ''}`, [
    words,
  ]);
}

function fightBadges(state: GameState, character: Character): HTMLElement[] {
  const fight = state.fight;
  const fighter = fight?.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === character.id,
  );
  if (!fight || !fighter) {
    return [];
  }
  return [
    ...(isDown(state, fighter) ? [badge(text('master_down'), 'bad')] : []),
    ...(isStunned(fight, fighter) ? [badge(text('master_stunned'), 'bad')] : []),
    ...(!fight.exploring && currentFighter(fight)?.id === fighter.id
      ? [badge(text('master_turn_now'), 'good')]
      : []),
    ...(!fight.exploring && fighter.acted ? [badge(text('master_acted'))] : []),
  ];
}

function pendingBadges(state: GameState, character: Character): HTMLElement[] {
  const spent = Object.values(state.spentUses[character.id] ?? {}).reduce(
    (sum, value) => sum + value,
    0,
  );
  return [
    ...(spent > 0 ? [badge(text('master_uses_spent', { value: spent }))] : []),
    ...(state.spoils.length > 0 ? [badge(text('master_found'), 'news')] : []),
    ...(rewardsOf(state, character.id).length > 0 ? [badge(text('master_reward'), 'news')] : []),
  ];
}

function lifeBar(current: number, most: number): HTMLElement {
  const fill = element('span', 'master-card__life-fill');
  fill.style.width = `${most > 0 ? Math.round((current / most) * 100) : 0}%`;
  return element('span', 'master-card__life', [fill]);
}

function partyCard(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  state: GameState,
  character: Character,
): HTMLElement {
  const health = healthOf(state, character);
  const stats = characterStats(state, character);
  const openSheet = () => {
    store.dispatch({ type: 'selectCharacter', id: character.id });
    brush.set({ sheetOpen: true, masterOpen: false });
  };
  const token = button('master-card__token', text('master_open_sheet'), openSheet);
  token.innerHTML = tokenOf(state, { kind: 'character', id: character.id });
  const state0 = isCreating(character)
    ? [badge(text('master_creating'))]
    : isWaiting(character)
      ? [badge(text('master_waiting'))]
      : [];
  const hurt = textButton('text-button', '−1', () =>
    store.dispatch({ type: 'hurt', character: character.id, amount: 1 }),
  );
  hurt.title = text('master_hurt');
  const mend = textButton('text-button', '+1', () =>
    store.dispatch({ type: 'hurt', character: character.id, amount: -1 }),
  );
  mend.title = text('master_mend');
  const heal = textButton('text-button', `❤ ${text('master_heal_short')}`, () =>
    store.dispatch({ type: 'healFully', character: character.id }),
  );
  heal.title = text('master_heal');
  const roll = textButton('text-button', `🎲 ${text('master_roll')}`, () =>
    openDicePanel(root, store, character.name),
  );
  roll.title = text('master_roll_for', { name: character.name });
  const free = character.bank.filter((piece) => piece === null).length;
  return element('article', 'master-card', [
    element('div', 'master-card__top', [
      token,
      element('div', 'master-card__who', [
        element('strong', 'master-card__name', [character.name]),
        ...(character.player ? [element('span', 'field__hint', [character.player])] : []),
      ]),
      textButton(
        'text-button text-button--primary master-card__sheet',
        `📜 ${text('master_open_sheet')}`,
        openSheet,
      ),
    ]),
    element('div', 'master-card__health', [
      lifeBar(health.current, health.most),
      element('span', 'master-card__numbers', [`${health.current}/${health.most}`]),
      hurt,
      mend,
      heal,
    ]),
    element('p', 'master-card__stats', [
      [
        `${text('stat_armourClass')} ${stats.armourClass.value}`,
        `${text('stat_movement')} ${stats.movement.value}`,
        `${text('stat_initiative')} ${stats.initiative.value}`,
        text('master_bank', { free, all: character.bank.length }),
      ].join(' · '),
    ]),
    element('div', 'master-card__badges', [
      ...state0,
      ...fightBadges(state, character),
      ...pendingBadges(state, character),
    ]),
    element('div', 'master-card__actions', [
      roll,
      textButton('text-button', `🎁 ${text('master_give')}`, () =>
        openGive(root, store, character),
      ),
    ]),
  ]);
}

export function renderMasterScreen(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  state: GameState,
): HTMLElement[] {
  const party = Object.values(state.characters).sort((a, b) => a.name.localeCompare(b.name, 'ca'));
  return [
    element('header', 'sheet__top', [element('h1', 'sheet__name', [text('master_screen_title')])]),
    ...firstSessionSection(store, state),
    ...renderWaylaid(store, state),
    element('section', 'section master-party', [
      element('header', 'section__header', [
        element('h2', 'section__title', [text('master_party_title')]),
      ]),
      party.length > 0
        ? element(
            'div',
            'master-party__cards',
            party.map((character) => partyCard(root, store, brush, state, character)),
          )
        : element('p', 'field__hint', [text('master_party_empty')]),
    ]),
    rollsSection(root, store, state),
    roadsSection(store, state),
    weatherSection(store, state),
    homeSection(store, state),
    veinSection(store, state),
    notesSection(root, store, state),
  ];
}
