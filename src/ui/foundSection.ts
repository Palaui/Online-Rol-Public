import { type TextKey, text } from '../content/text/texts.ts';
import { pieceAt, type SlotRef } from '../core/character/slots.ts';
import { rollCheck } from '../core/dice/dice.ts';
import { isFood } from '../core/food/foodBag.ts';
import { type PieceDiff, pieceDiff, spoilTargets, statRows } from '../core/state/compare.ts';
import type { Character, GameState, Piece } from '../core/state/gameState.ts';
import { mayHandle, spoilUse } from '../core/state/spoils.ts';
import type { Store } from '../core/state/store.ts';
import { blockedBecause, element, textButton } from './dom.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

const WEAPON_STATS: Readonly<Record<string, TextKey>> = {
  attack: 'field_attack',
  precision: 'stat_armourClassReduction',
  range: 'field_range',
  slots: 'compare_slots',
};

function pieceLabel(state: GameState, piece: Piece): HTMLElement {
  const view = describePiece(state, piece);
  const icon = element('span', 'fight-loot__icon');
  const name = element('span', 'fight-loot__name', [view?.name ?? '?']);
  if (view) {
    icon.style.setProperty('--rarity', rarityColor(view.rarity));
    icon.innerHTML = pieceIcon(view);
    name.style.color = rarityColor(view.rarity);
  }
  return element('span', 'found-pieces__label', [icon, name]);
}

function statName(stat: string): string {
  const weapon = WEAPON_STATS[stat];
  return weapon ? text(weapon) : text(`stat_${stat}` as TextKey);
}

export function diffParts(diff: PieceDiff): HTMLElement[] {
  const parts = [
    ...diff.stats.map((each) =>
      element('span', each.change > 0 ? 'compare--up' : 'compare--down', [
        `${each.change > 0 ? '+' : '−'}${Math.abs(each.change)} ${statName(each.stat)}`,
      ]),
    ),
    ...diff.gained.map((name) => element('span', 'compare--up', [`+ ${name}`])),
    ...diff.lost.map((name) => element('span', 'compare--down', [`− ${name}`])),
  ];
  return parts.length > 0 ? parts : [element('span', 'compare--same', [text('compare_same')])];
}

function slotName(state: GameState, who: Character, slot: SlotRef): string {
  const there = pieceAt(who, slot);
  if (there) {
    return describePiece(state, there)?.name ?? '?';
  }
  if (slot.area === 'weaponGems') {
    const weapon = who.weapons[slot.index];
    const name = weapon ? (describePiece(state, weapon)?.name ?? '?') : '?';
    return text('found_free_in', { name });
  }
  return text('found_free');
}

function badge(state: GameState, piece: Piece | null): HTMLElement {
  const view = piece && describePiece(state, piece);
  const icon = element('span', `found-badge${view ? '' : ' found-badge--empty'}`);
  if (view) {
    icon.style.setProperty('--rarity', rarityColor(view.rarity));
    icon.innerHTML = pieceIcon(view);
  }
  return icon;
}

function statTable(state: GameState, piece: Piece, there: Piece | null): HTMLElement {
  const rows = statRows(state, piece, there).map((row) => {
    const change = row.after - row.before;
    const tone = change > 0 ? 'compare--up' : change < 0 ? 'compare--down' : 'compare--same';
    return element('tr', '', [
      element('th', '', [statName(row.stat)]),
      element('td', 'compare--same', [String(row.before)]),
      element('td', 'compare--same', ['→']),
      element('td', tone, [String(row.after)]),
    ]);
  });
  const diff = pieceDiff(state, piece, there);
  const skills = [
    ...diff.gained.map((name) => element('li', 'compare--up', [`+ ${name}`])),
    ...diff.lost.map((name) => element('li', 'compare--down', [`− ${name}`])),
  ];
  return element('div', 'found-compare', [
    ...(rows.length > 0 ? [element('table', 'found-compare__stats', rows)] : []),
    ...(skills.length > 0 ? [element('ul', 'found-compare__skills', skills)] : []),
    ...(rows.length === 0 && skills.length === 0
      ? [element('span', 'compare--same', [text('compare_same')])]
      : []),
  ]);
}

export function swapBlock(who: Character, there: Piece | null): string | null {
  return there !== null && !who.bank.includes(null)
    ? text('found_why_swap', { name: who.name })
    : null;
}

export function bankBlock(who: Character, device: boolean): string | null {
  return !device && !who.bank.includes(null) ? text('found_why_bank', { name: who.name }) : null;
}

function foodBlock(state: GameState): string | null {
  return state.foodBag.includes(null) ? null : text('found_why_food');
}

function targets(store: Store, state: GameState, who: Character, piece: Piece, index: number) {
  return spoilTargets(state, who, piece).map((slot) => {
    const there = pieceAt(who, slot) ?? null;
    const place = textButton('text-button found-target__place', text('found_place'), () =>
      store.dispatch({ type: 'placeSpoil', character: who.id, index, slot }),
    );
    blockedBecause(place, swapBlock(who, there));
    const where = element('span', 'found-target__where', [slotName(state, who, slot)]);
    const view = there && describePiece(state, there);
    if (view) {
      where.style.color = rarityColor(view.rarity);
    }
    return element('li', 'found-target', [
      element('div', 'found-target__swap', [badge(state, there), '→', badge(state, piece)]),
      element('div', 'found-target__body', [
        element('span', 'field__hint', [text('found_now')]),
        where,
        statTable(state, piece, there),
      ]),
      place,
    ]);
  });
}

function foundRow(store: Store, state: GameState, who: Character, piece: Piece, index: number) {
  const device = piece.kind === 'device';
  const food = isFood(state, piece);
  const use = spoilUse(state, who.id, index);
  const bank = textButton(
    'text-button text-button--primary',
    text(device ? 'found_unlock' : food ? 'found_food_bag' : 'found_bank'),
    () => store.dispatch({ type: 'takeSpoil', character: who.id, index }),
  );
  blockedBecause(bank, food ? foodBlock(state) : bankBlock(who, device));
  const using = use
    ? [
        textButton('text-button text-button--primary', text('found_use'), () =>
          store.dispatch({
            type: 'useSpoil',
            character: who.id,
            index,
            face: rollCheck(Math.random),
            at: Date.now(),
            reason: text('found_use_reason'),
          }),
        ),
      ]
    : [];
  const spots = device ? [] : targets(store, state, who, piece, index);
  const view = describePiece(state, piece);
  const name = element('strong', 'found-card__name', [view?.name ?? '?']);
  if (view) {
    name.style.color = rarityColor(view.rarity);
  }
  return element('li', 'found-pieces__piece found-card', [
    element('div', 'found-card__head', [
      badge(state, piece),
      element('div', 'found-card__title', [
        name,
        ...(view ? [element('span', 'field__hint', [view.kindLabel])] : []),
      ]),
    ]),
    ...(view && view.details.length > 0
      ? [
          element(
            'ul',
            'found-card__details',
            view.details.map((each) => element('li', '', [each])),
          ),
        ]
      : []),
    element('span', 'found-pieces__actions', [...using, bank]),
    ...(use === 'turn' ? [element('p', 'field__hint', [text('found_use_turn')])] : []),
    ...(spots.length > 0
      ? [
          element('h3', 'found-card__where', [text('found_where')]),
          element('ul', 'found-targets', spots),
        ]
      : []),
  ]);
}

function bankRoom(store: Store, state: GameState, who: Character): HTMLElement[] {
  if (who.bank.includes(null)) {
    return [];
  }
  return [
    element('p', 'field__hint', [text('found_bank_full', { name: who.name })]),
    element(
      'ul',
      'found-pieces__list',
      who.bank.flatMap((piece, index) =>
        piece
          ? [
              element('li', 'found-pieces__row', [
                pieceLabel(state, piece),
                element('span', 'found-pieces__actions', [
                  textButton('text-button text-button--danger', text('found_drop'), () =>
                    store.dispatch({ type: 'dropFromBank', character: who.id, index }),
                  ),
                ]),
              ]),
            ]
          : [],
      ),
    ),
  ];
}

export function foundWaiting(state: GameState): boolean {
  return (
    state.spoils.length > 0 &&
    Object.values(state.characters).some((each) => mayHandle(state, each.id))
  );
}

export function renderFoundSection(store: Store, state: GameState, who: Character): HTMLElement[] {
  if (state.spoils.length === 0 || !mayHandle(state, who.id)) {
    return [];
  }
  return [
    element('section', 'section found-pieces', [
      element('header', 'section__header', [
        element('h2', 'section__title', [text('found_title')]),
      ]),
      element('p', 'field__hint', [text('found_hint', { name: who.name })]),
      element(
        'ul',
        'found-pieces__list',
        state.spoils.map((piece, index) => foundRow(store, state, who, piece, index)),
      ),
      ...bankRoom(store, state, who),
    ]),
  ];
}
