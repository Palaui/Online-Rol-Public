import { text } from '../content/text/texts.ts';
import { type FamilyKind, isRevealed } from '../core/reveal/reveal.ts';
import type { GameState, Monster } from '../core/state/gameState.ts';
import { visibleMembers } from './bookOutline.ts';
import { button, element } from './dom.ts';
import type { Member } from './familyGroups.ts';
import { gemIconSvg } from './gemIcon.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor, rarityName } from './rarityColors.ts';

interface Known {
  readonly id: string;
  readonly name: string;
  readonly rarity: number;
  readonly family: string | null;
}

function card(
  icon: string,
  name: string,
  rarity: number,
  kind: string,
  onOpen: () => void,
): HTMLElement {
  const holder = element('span', 'catalogue__icon');
  holder.innerHTML = icon;
  const entry = button('catalogue__entry catalogue__entry--known', name, onOpen);
  entry.append(
    holder,
    element('span', 'catalogue__text', [rarityName(name, rarity), element('small', '', [kind])]),
  );
  return element('div', 'catalogue__row', [entry]);
}

function unknown(rarity: number, onOpen: () => void): HTMLElement {
  const entry = button('catalogue__entry catalogue__entry--unknown', '?', onOpen);
  entry.append(
    element('span', 'catalogue__icon', ['?']),
    element('span', 'catalogue__text', [
      element('strong', '', ['?']),
      element('small', '', [text('rarity', { value: rarity })]),
    ]),
  );
  entry.style.borderColor = rarityColor(rarity);
  return element('div', 'catalogue__row', [entry]);
}

export function gemCard(state: GameState, id: string, onOpen: () => void): HTMLElement {
  const view = describePiece(state, { kind: 'gem', gem: id });
  return card(
    view ? pieceIcon(view) : '',
    view?.name ?? '',
    view?.rarity ?? 0,
    view?.kindLabel ?? '',
    onOpen,
  );
}

export function weaponCard(state: GameState, id: string, onOpen: () => void): HTMLElement {
  const view = describePiece(state, { kind: 'weapon', weapon: id, gems: [] });
  return card(
    view ? pieceIcon(view) : '',
    view?.name ?? '',
    view?.rarity ?? 0,
    view?.kindLabel ?? '',
    onOpen,
  );
}

export function monsterCard(state: GameState, monster: Monster, onOpen: () => void): HTMLElement {
  const core = monster.core && state.gems[monster.core.gem];
  return card(
    core ? gemIconSvg(core.type, core.rarity) : '',
    monster.name,
    monster.rarity,
    text('monster_label', { value: monster.rarity }),
    onOpen,
  );
}

export function knownMembers(
  state: GameState,
  kind: FamilyKind,
  items: readonly Known[],
  show: (id: string) => HTMLElement,
  open: (id: string) => void,
): Member[] {
  return visibleMembers(state, kind, items)
    .sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca'))
    .map((item) => {
      const make = () =>
        isRevealed(state, kind, item.id)
          ? show(item.id)
          : unknown(item.rarity, () => open(item.id));
      return {
        id: item.id,
        family: item.family,
        rarity: item.rarity,
        links: [],
        row: make(),
        node: make,
      };
    });
}
