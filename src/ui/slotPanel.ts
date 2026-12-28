import { text } from '../content/text/texts.ts';
import { freeBankSlot } from '../core/character/masterSlots.ts';
import { accepts, pieceAt, type SlotRef } from '../core/character/slots.ts';
import {
  FILTER_KINDS,
  type FilterFacts,
  gemFacts,
  matchesFilter,
  NO_FILTER,
  type PieceFilter,
  weaponFacts,
} from '../core/gems/pieceFilter.ts';
import type { NewPiece } from '../core/state/actions.ts';
import { beingOf } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import { reduce } from '../core/state/reduce.ts';
import type { Store } from '../core/state/store.ts';
import { anyPiece } from './chestPanel.ts';
import { button, closeButton, element, textButton } from './dom.ts';
import { linkTerms } from './glossary.ts';
import { pieceFacts, pieceIconBox } from './pieceCard.ts';
import { pieceFilterBar } from './pieceFilterBar.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

const AREA_KEYS = {
  core: 'slot_area_core',
  passives: 'slot_area_passives',
  weapons: 'slot_area_weapons',
  weaponGems: 'slot_area_weaponGems',
  skills: 'slot_area_skills',
  bank: 'slot_area_bank',
} as const;

function factsOf(state: GameState, wanted: NewPiece, name: string, rarity: number): FilterFacts {
  if (wanted.kind === 'gem') {
    const gem = state.gems[wanted.gem];
    if (gem) {
      return gemFacts(gem);
    }
  }
  if (wanted.kind === 'weapon') {
    const weapon = state.weapons[wanted.weapon];
    if (weapon) {
      return weaponFacts(state, weapon);
    }
  }
  return { name, kind: 'device', rarity, family: null, stats: [] };
}

function fittingPieces(state: GameState, slot: SlotRef): NewPiece[] {
  return anyPiece(state).filter((wanted) => {
    const piece = newPieceFor(state, wanted);
    return piece !== null && accepts(state, slot, piece);
  });
}

function sureButton(label: string, sure: string, onSure: () => void): HTMLButtonElement {
  const press = textButton('text-button text-button--danger', label, () => {
    if (press.dataset.sure !== 'yes') {
      press.dataset.sure = 'yes';
      press.textContent = sure;
      press.setAttribute('aria-label', sure);
      return;
    }
    onSure();
  });
  return press;
}

function picker(state: GameState, slot: SlotRef, choose: (piece: NewPiece) => void): HTMLElement {
  const pieces = fittingPieces(state, slot).flatMap((wanted) => {
    const piece = newPieceFor(state, wanted);
    const view = piece && describePiece(state, piece);
    return view ? [{ wanted, view, facts: factsOf(state, wanted, view.name, view.rarity) }] : [];
  });
  const kinds = FILTER_KINDS.filter((kind) => pieces.some(({ facts }) => facts.kind === kind));
  const list = element('div', 'catalogue__list slot-panel__list');
  const show = (filter: PieceFilter) => {
    const shown = pieces.filter(({ facts }) => matchesFilter(facts, filter));
    list.replaceChildren(
      ...(shown.length === 0 ? [element('p', 'field__hint', [text('filter_none')])] : []),
      ...shown.map(({ wanted, view }) => {
        const row = button('catalogue__entry', view.name, () => choose(wanted));
        const name = element('strong', '', [view.name]);
        name.style.color = rarityColor(view.rarity);
        row.append(
          pieceIconBox(view),
          element('span', 'catalogue__text', [
            name,
            element('small', '', linkTerms(view.kindLabel)),
          ]),
        );
        return row;
      }),
    );
  };
  show(NO_FILTER);
  return element('div', 'slot-panel__picker', [
    pieceFilterBar(state, NO_FILTER, kinds, show),
    list,
  ]);
}

export function openSlotPanel(root: HTMLElement, store: Store, slot: SlotRef): void {
  const overlay = element('div', 'catalogue slot-panel');
  const panel = element('div', 'catalogue__panel');
  overlay.append(panel);
  let picking = false;
  let stop = () => {};
  const close = () => {
    stop();
    overlay.remove();
  };
  const act = (action: Parameters<Store['dispatch']>[0]) => {
    store.dispatch(action);
    close();
  };
  const render = () => {
    const state = store.getState();
    const being = beingOf(state, slot.character);
    const piece = being && pieceAt(being, slot);
    if (!being || piece === undefined) {
      close();
      return;
    }
    const view = piece && describePiece(state, piece);
    const closeIcon = closeButton(text('close'), close);
    const where = text('slot_panel_title', {
      area: text(AREA_KEYS[slot.area]),
      name: being.name,
    });
    const touch = { type: 'touchSlot', slot } as const;
    const held = state.hand && describePiece(state, state.hand);
    const swaps = held && reduce(state, touch) !== state;
    const stashes =
      piece !== null &&
      slot.area !== 'bank' &&
      slot.area !== 'core' &&
      freeBankSlot(state, slot.character) >= 0;
    const name = view && element('h2', 'hand__name', [view.name]);
    if (name && view) {
      name.style.color = rarityColor(view.rarity);
    }
    panel.replaceChildren(
      element('header', 'catalogue__header', [
        view
          ? element('div', 'piece-card__title', [
              pieceIconBox(view),
              element('div', 'hand__body', [
                element('span', 'hand__title', [where]),
                ...(name ? [name] : []),
              ]),
            ])
          : element('h2', '', [where]),
        closeIcon,
      ]),
      ...(view ? [element('div', 'hand__body', pieceFacts(view))] : []),
      element('div', 'piece-card__actions slot-panel__actions', [
        textButton(
          `text-button${picking ? '' : ' text-button--primary'}`,
          text(piece ? 'slot_replace' : 'slot_put'),
          () => {
            picking = !picking;
            render();
          },
        ),
        ...(swaps && held
          ? [textButton('text-button', text('piece_swap', { name: held.name }), () => act(touch))]
          : []),
        ...(stashes
          ? [textButton('text-button', text('slot_stash'), () => act({ type: 'stashSlot', slot }))]
          : []),
        ...(piece && !state.hand && slot.area !== 'core'
          ? [textButton('text-button', text('piece_take'), () => act(touch))]
          : []),
        ...(piece && slot.area !== 'core'
          ? [
              sureButton(text('slot_delete'), text('slot_delete_sure'), () =>
                act({ type: 'setSlot', slot, piece: null }),
              ),
            ]
          : []),
      ]),
      ...(picking
        ? [picker(state, slot, (wanted) => act({ type: 'setSlot', slot, piece: wanted }))]
        : []),
    );
    if (picking) {
      panel.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    }
  };
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
  render();
  stop = store.subscribe(() => {
    if (!picking) {
      render();
    }
  });
}
