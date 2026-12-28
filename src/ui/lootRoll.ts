import { text } from '../content/text/texts.ts';
import { DIE_SIDES, drawLoot, rollDie } from '../core/loot/loot.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { Character, GameState, Piece } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, element } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { field, selectList, stepper } from './formControls.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';

function shown(piece: NewPiece): Piece {
  return piece.kind === 'weapon' ? { kind: 'weapon', weapon: piece.weapon, gems: [] } : piece;
}

function freeSlots(character: Character): number {
  return character.bank.filter((piece) => piece === null).length;
}

function dropList(state: GameState, drop: readonly NewPiece[]): HTMLElement {
  if (drop.length === 0) {
    return element('div', 'catalogue__list');
  }
  return element(
    'div',
    'catalogue__list',
    drop.map((piece) => {
      const view = describePiece(state, shown(piece));
      const icon = element('span', 'catalogue__icon');
      icon.innerHTML = view ? pieceIcon(view) : '';
      return element('div', 'catalogue__entry', [
        icon,
        element('span', 'catalogue__text', [
          element('strong', '', [view?.name ?? '']),
          element('small', '', [view?.kindLabel ?? '']),
        ]),
      ]);
    }),
  );
}

export function openLootRoll(root: HTMLElement, store: Store, monsterId: string): void {
  const state = store.getState();
  const monster = state.monsters[monsterId];
  const characters = Object.values(state.characters);
  if (!monster || characters.length === 0) {
    return;
  }
  let roll = rollDie(Math.random);
  let drop: NewPiece[] = [];
  let receiver = state.characters[state.selected] ?? characters[0];
  const panel = openPanel(
    root,
    text('loot_roll_title', { name: monster.name }),
    () => receiver && store.dispatch({ type: 'giveLoot', character: receiver.id, pieces: drop }),
    undefined,
    text('loot_give'),
  );
  const result = element('div', 'loot__drop');
  const refresh = () => {
    const free = receiver ? freeSlots(receiver) : 0;
    const messages =
      drop.length === 0
        ? [text('loot_drop_nothing')]
        : free < drop.length
          ? [text('loot_bank_full', { value: drop.length, name: receiver?.name ?? '' })]
          : [];
    panel.say('', messages);
  };
  const draw = () => {
    drop = drawLoot(state, monster.loot, roll, Math.random);
    result.replaceChildren(field(text('loot_drop'), dropList(state, drop)));
    refresh();
  };
  const die = element('div', 'loot__die');
  const showDie = () => {
    die.replaceChildren(
      stepper(text('loot_roll_die'), roll, 1, DIE_SIDES, (value) => {
        roll = value;
        draw();
      }),
    );
  };
  const reroll = button('text-button', text('loot_reroll'), () => {
    roll = rollDie(Math.random);
    showDie();
    draw();
  });
  reroll.textContent = `🎲 ${text('loot_reroll')}`;
  const receivers = selectList(
    text('loot_give_to'),
    characters.map((character) => ({
      value: character.id,
      label: text('loot_free_slots', { name: character.name, value: freeSlots(character) }),
    })),
    receiver?.id ?? '',
    (id) => {
      receiver = state.characters[id];
      refresh();
    },
  );
  panel.body.append(
    die,
    element('div', 'party__tools', [reroll]),
    result,
    field(text('loot_give_to'), receivers),
  );
  showDie();
  draw();
}
