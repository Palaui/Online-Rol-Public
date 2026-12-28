import { text } from '../content/text/texts.ts';
import { pieceAt, type SlotRef } from '../core/character/slots.ts';
import { beingOf } from '../core/state/beings.ts';
import { cartReachable } from '../core/state/cart.ts';
import type { GameState } from '../core/state/gameState.ts';
import { mayGiveTo } from '../core/state/giving.ts';
import { chestReachable } from '../core/state/partyChest.ts';
import { reduce } from '../core/state/reduce.ts';
import type { Store } from '../core/state/store.ts';
import { closeButton, element, sureButton, textButton } from './dom.ts';
import { linkTerms } from './glossary.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece, type PieceView } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';
import { tierTools } from './tierTools.ts';

export function pieceFacts(view: PieceView): HTMLElement[] {
  return [
    ...(view.description ? [element('p', 'hand__description', [view.description])] : []),
    element(
      'div',
      'hand__chips',
      view.details.map((line) => element('span', 'chip', linkTerms(line))),
    ),
  ];
}

export function pieceIconBox(view: PieceView): HTMLElement {
  const icon = element('div', 'hand__icon');
  icon.innerHTML = pieceIcon(view);
  icon.style.setProperty('--rarity', rarityColor(view.rarity));
  return icon;
}

function cardAction(state: GameState, slot: SlotRef, close: () => void, store: Store) {
  const touch = { type: 'touchSlot', slot } as const;
  const held = state.hand && describePiece(state, state.hand);
  if (reduce(state, touch) === state) {
    return [
      element('p', 'hand__hint', [
        text(slot.area === 'core' ? 'piece_core_stays' : held ? 'piece_no_swap' : 'piece_stays'),
      ]),
    ];
  }
  return [
    textButton(
      'text-button text-button--primary',
      held ? text('piece_swap', { name: held.name }) : text('piece_take'),
      () => {
        close();
        store.dispatch(touch);
      },
    ),
  ];
}

function cartAction(state: GameState, slot: SlotRef, close: () => void, store: Store) {
  const piece = slot.area === 'bank' ? state.characters[slot.character]?.bank[slot.index] : null;
  if (!piece || piece.kind === 'device' || !state.cart || !cartReachable(state)) {
    return [];
  }
  const stow = textButton('text-button', text('cart_stow'), () => {
    close();
    store.dispatch({ type: 'stowInCart', character: slot.character, index: slot.index });
  });
  stow.disabled = !state.cart.includes(null);
  return stow.disabled ? [stow, element('span', 'field__hint', [text('cart_full')])] : [stow];
}

function chestAction(state: GameState, slot: SlotRef, close: () => void, store: Store) {
  const piece = slot.area === 'bank' ? state.characters[slot.character]?.bank[slot.index] : null;
  if (!piece || piece.kind === 'device' || !chestReachable(state)) {
    return [];
  }
  const stow = textButton('text-button', text('chest_stow'), () => {
    close();
    store.dispatch({ type: 'stowInChest', character: slot.character, index: slot.index });
  });
  stow.disabled = !state.chest.includes(null);
  return stow.disabled ? [stow, element('span', 'field__hint', [text('chest_full')])] : [stow];
}

function giveAction(state: GameState, slot: SlotRef, close: () => void, store: Store) {
  const piece = slot.area === 'bank' ? state.characters[slot.character]?.bank[slot.index] : null;
  if (!piece || piece.kind === 'device') {
    return [];
  }
  const mates = Object.values(state.characters).filter((mate) =>
    mayGiveTo(state, slot.character, mate.id),
  );
  if (mates.length === 0) {
    return [];
  }
  return [
    element('div', 'piece-card__give', [
      element('small', 'field__hint', [text('give_to')]),
      ...mates.map((mate) => {
        const full = !mate.bank.includes(null);
        const give = textButton(
          'text-button',
          full ? text('give_full', { name: mate.name }) : mate.name,
          () => {
            close();
            store.dispatch({
              type: 'givePiece',
              from: slot.character,
              index: slot.index,
              to: mate.id,
            });
          },
        );
        give.disabled = full;
        return give;
      }),
    ]),
  ];
}

function dropAction(state: GameState, slot: SlotRef, close: () => void, store: Store) {
  const piece = slot.area === 'bank' ? state.characters[slot.character]?.bank[slot.index] : null;
  if (!piece || piece.kind === 'device') {
    return [];
  }
  return [
    sureButton(text('bank_drop'), text('bank_drop_sure'), () => {
      close();
      store.dispatch({ type: 'dropFromBank', character: slot.character, index: slot.index });
    }),
  ];
}

export function openPieceCard(root: HTMLElement, store: Store, slot: SlotRef): void {
  const state = store.getState();
  const being = beingOf(state, slot.character);
  const piece = being && pieceAt(being, slot);
  const view = piece && describePiece(state, piece);
  if (!view) {
    return;
  }
  openViewCard(root, view, (close) => [
    ...cardAction(state, slot, close, store),
    ...giveAction(state, slot, close, store),
    ...cartAction(state, slot, close, store),
    ...chestAction(state, slot, close, store),
    ...tierTools(state, slot, close, store),
    ...dropAction(state, slot, close, store),
  ]);
}

export function openViewCard(
  root: HTMLElement,
  view: PieceView,
  actions: (close: () => void) => HTMLElement[],
): void {
  const overlay = element('div', 'catalogue piece-card');
  const close = () => overlay.remove();
  const closeIcon = closeButton(text('close'), close);
  const name = element('h2', 'hand__name', [view.name]);
  name.style.color = rarityColor(view.rarity);
  overlay.append(
    element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [
        element('div', 'piece-card__title', [
          pieceIconBox(view),
          element('div', 'hand__body', [
            element('span', 'hand__title', linkTerms(view.kindLabel)),
            name,
          ]),
        ]),
        closeIcon,
      ]),
      element('div', 'hand__body', pieceFacts(view)),
      element('div', 'piece-card__actions', actions(close)),
    ]),
  );
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
}
