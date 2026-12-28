import { text } from '../content/text/texts.ts';
import { closingType, rollFightLoot as rollLoot } from '../core/online/machine.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState, Piece } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

function shownDrop(piece: NewPiece): Piece {
  return piece.kind === 'weapon' ? { ...piece, gems: [] } : piece;
}

function describeDrop(state: GameState, piece: NewPiece): string {
  return describePiece(state, shownDrop(piece))?.name ?? '';
}

export { closingType };

export function rollFightLoot(state: GameState) {
  const loot = rollLoot(state, Math.random, Date.now(), text('fight_loot_reason'));
  return {
    ...loot,
    rolled: loot.rolled.map((each) => ({ ...each, monster: state.monsters[each.template] })),
  };
}

export function lootName(state: GameState, piece: NewPiece): string {
  return describeDrop(state, piece);
}

function dropItem(state: GameState, piece: NewPiece): HTMLElement {
  const view = describePiece(state, shownDrop(piece));
  const name = element('span', 'fight-loot__name', [view?.name ?? '']);
  const icon = element('span', 'fight-loot__icon');
  if (view) {
    name.style.color = rarityColor(view.rarity);
    icon.style.setProperty('--rarity', rarityColor(view.rarity));
    icon.innerHTML = pieceIcon(view);
  }
  return element('li', 'fight-loot__piece', [icon, name]);
}

export function openFightLoot(root: HTMLElement, store: Store): void {
  const state = store.getState();
  if (!state.fight) {
    return;
  }
  const { rolled, drop, rolls } = rollFightLoot(state);
  const panel = openPanel(
    root,
    text('fight_loot_title'),
    () => store.dispatch({ type: closingType(state), pieces: drop, rolls }),
    undefined,
    text(closingType(state) === 'endEncounter' ? 'fight_back_to_exploring' : 'fight_end'),
  );
  const lines = rolled.map(({ monster, face, pieces }) =>
    element('li', 'loot__line fight-loot__line', [
      element('span', 'fight-loot__roll', [
        text('fight_loot_rolls', { name: monster?.name ?? '', face }),
      ]),
      pieces.length > 0
        ? element(
            'ul',
            'fight-loot__pieces',
            pieces.map((piece) => dropItem(state, piece)),
          )
        : element('span', 'fight-loot__nothing', [text('fight_loot_nothing')]),
    ]),
  );
  panel.body.append(
    lines.length > 0
      ? element('ul', 'loot__lines', lines)
      : element('p', 'field__hint', [text('fight_loot_none')]),
    ...(drop.length > 0 ? [element('p', 'field__hint', [text('fight_loot_spoils_hint')])] : []),
  );
  panel.say('', []);
}
