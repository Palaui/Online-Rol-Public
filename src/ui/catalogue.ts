import { text } from '../content/text/texts.ts';
import { forgeLevelFor } from '../core/gems/devices.ts';
import type { Gem } from '../core/gems/gems.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState, Piece } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import type { TreeLink } from './familyTree.ts';
import { openGemEditor } from './gemEditor.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityName } from './rarityColors.ts';
import { revealToggle } from './revealToggle.ts';
import { openWeaponEditor } from './weaponEditor.ts';

function deviceNote(state: GameState, copies: number): string {
  const level = forgeLevelFor(copies);
  if (level !== null) {
    return text('devices_forge', { level });
  }
  return text(state.devices.includes(copies) ? 'devices_unlocked' : 'devices_locked');
}

export function pieceRow(
  root: HTMLElement,
  store: Store,
  state: GameState,
  piece: NewPiece,
  onOpen?: () => void,
): HTMLElement {
  const shown: Piece =
    piece.kind === 'weapon' ? { kind: 'weapon', weapon: piece.weapon, gems: [] } : piece;
  const view = describePiece(state, shown);
  const name = view?.name ?? '';
  const take = button(
    'catalogue__entry',
    onOpen ? name : text('take_piece', { name }),
    onOpen ?? (() => store.dispatch({ type: 'takeNew', piece })),
  );
  const icon = element('span', 'catalogue__icon');
  icon.innerHTML = view ? pieceIcon(view) : '';
  take.append(
    icon,
    element('span', 'catalogue__text', [
      rarityName(name, view?.rarity ?? 0),
      element('small', '', [
        piece.kind === 'device' ? deviceNote(state, piece.copies) : (view?.kindLabel ?? ''),
      ]),
    ]),
  );
  if (piece.kind === 'device' && forgeLevelFor(piece.copies) !== null) {
    take.disabled = true;
    return element('div', 'catalogue__row', [take]);
  }
  if (piece.kind === 'device') {
    const owned = state.devices.includes(piece.copies);
    take.disabled = true;
    return element('div', 'catalogue__row', [
      take,
      textButton(
        `text-button${owned ? ' text-button--danger' : ' text-button--primary'}`,
        text(owned ? 'devices_remove' : 'devices_add'),
        () => store.dispatch({ type: 'setDevice', copies: piece.copies, owned: !owned }),
      ),
    ]);
  }
  const edit = button('round-button catalogue__edit', text('edit', { name }), () => {
    if (piece.kind === 'gem') {
      openGemEditor(root, store, piece.gem);
    } else {
      openWeaponEditor(root, store, piece.weapon);
    }
  });
  edit.textContent = '✎';
  const reveal =
    piece.kind === 'gem'
      ? revealToggle(store, 'gem', piece.gem, name)
      : revealToggle(store, 'weapon', piece.weapon, name);
  return element('div', 'catalogue__row', [take, edit, reveal]);
}

export function evolutionLinks(gem: Gem): TreeLink[] {
  const divergent = gem.evolutions.length > 1;
  return gem.evolutions.map((row) => ({
    to: row.gem,
    label: divergent ? text('evolution_range', { from: row.from, to: row.to }) : '',
  }));
}

export function newButton(label: string, open: () => void): HTMLButtonElement {
  const created = button('text-button', label, open);
  created.textContent = `+ ${label}`;
  return created;
}
