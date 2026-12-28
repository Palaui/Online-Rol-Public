import { text } from '../content/text/texts.ts';
import { MERGE_COPIES } from '../core/gems/devices.ts';
import type { BattleMap } from '../core/map/battleMap.ts';
import { LONGEST_SAYING } from '../core/map/people.ts';
import { vendorPortrait } from '../core/map/personFace.ts';
import {
  BAG_SIZES,
  HIGHEST_PRICE,
  LARGEST_STOCK,
  LONGEST_VENDOR_NAME,
  pieceValue,
  type StockItem,
  type StockPiece,
  type Vendor,
} from '../core/shops/shops.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { faceEditor } from './faceEditor.ts';
import { field, selectList, stepper } from './formControls.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityLabel } from './rarityColors.ts';

export function stockName(state: GameState, piece: StockPiece): string {
  if (piece.kind === 'bag') {
    return text('bag_name', { value: piece.slots });
  }
  if (piece.kind === 'mount') {
    return state.mounts[piece.mount]?.name ?? '?';
  }
  if (piece.kind === 'look') {
    return text('look_for_sale', { name: state.looks[piece.look]?.name ?? '?' });
  }
  if (piece.kind === 'rumour') {
    const about =
      piece.about === 'place'
        ? state.places[piece.id]?.name
        : state.monsterFamilies[piece.id]?.name;
    return text('rumour_name', { name: about ?? '?' });
  }
  const shown = piece.kind === 'weapon' ? { ...piece, gems: [] } : piece;
  const view = describePiece(state, shown);
  const name = view ? rarityLabel(view.name, view.rarity) : '?';
  const set = piece.kind === 'weapon' ? (piece.gems ?? []) : [];
  return set.length > 0
    ? text('piece_with_gems', {
        name,
        gems: set.map((gem) => state.gems[gem]?.name ?? '?').join(', '),
      })
    : name;
}

function pieceKey(piece: StockPiece): string {
  switch (piece.kind) {
    case 'bag':
      return `bag:${piece.slots}`;
    case 'mount':
      return `mount:${piece.mount}`;
    case 'rumour':
      return `rumour:${piece.about}:${piece.id}`;
    case 'look':
      return `look:${piece.look}`;
    case 'gem':
      return `gem:${piece.gem}`;
    case 'weapon':
      return `weapon:${piece.weapon}`;
    case 'device':
      return `device:${piece.copies}`;
  }
}

function sellable(state: GameState): StockPiece[] {
  return [
    ...BAG_SIZES.map((slots): StockPiece => ({ kind: 'bag', slots })),
    ...Object.values(state.mounts)
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'ca'))
      .map((mount): StockPiece => ({ kind: 'mount', mount: mount.id })),
    ...Object.values(state.looks)
      .filter((look) => look.reward === null)
      .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
      .map((look): StockPiece => ({ kind: 'look', look: look.id })),
    ...Object.values(state.monsterFamilies)
      .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
      .map((family): StockPiece => ({ kind: 'rumour', about: 'monsterFamily', id: family.id })),
    ...Object.values(state.places)
      .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
      .map((place): StockPiece => ({ kind: 'rumour', about: 'place', id: place.id })),
    ...MERGE_COPIES.map((copies): NewPiece => ({ kind: 'device', copies })),
    ...Object.values(state.weapons)
      .sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca'))
      .map((weapon): NewPiece => ({ kind: 'weapon', weapon: weapon.id })),
    ...Object.values(state.gems)
      .filter((gem) => gem.type !== 'money')
      .sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca'))
      .map((gem): NewPiece => ({ kind: 'gem', gem: gem.id })),
  ];
}

export function renderVendorEditor(
  store: Store,
  map: BattleMap,
  vendor: Vendor,
  onRemoved: () => void,
): HTMLElement {
  const state = store.getState();
  const save = (change: Partial<Vendor>) =>
    store.dispatch({ type: 'saveVendor', map: map.id, vendor: { ...vendor, ...change } });
  const changeItem = (index: number, change: Partial<StockItem> | null) =>
    save({
      stock: vendor.stock.flatMap((item, at) =>
        at !== index ? [item] : change === null ? [] : [{ ...item, ...change }],
      ),
    });
  const name = element('input', 'input');
  name.value = vendor.name;
  name.maxLength = LONGEST_VENDOR_NAME;
  name.addEventListener('change', () => save({ name: name.value }));
  const says = element('input', 'input');
  says.value = vendor.says ?? '';
  says.maxLength = LONGEST_SAYING;
  says.addEventListener('change', () => {
    const { says: _, ...rest } = vendor;
    store.dispatch({
      type: 'saveVendor',
      map: map.id,
      vendor: says.value.trim() ? { ...rest, says: says.value.trim() } : rest,
    });
  });
  const closes = field(
    text('vendor_closes'),
    textButton(
      'text-button',
      `${vendor.closesAtNight ? '☑' : '☐'} ${text('vendor_closes_label')}`,
      () => {
        const { closesAtNight: _, ...rest } = vendor;
        store.dispatch({
          type: 'saveVendor',
          map: map.id,
          vendor: vendor.closesAtNight ? rest : { ...rest, closesAtNight: true },
        });
      },
    ),
  );
  const choices = sellable(state);
  let adding: StockPiece | undefined = choices[0];
  const picker = selectList(
    text('vendor_add'),
    choices.map((piece) => ({ value: pieceKey(piece), label: stockName(state, piece) })),
    adding ? pieceKey(adding) : '',
    (chosen) => {
      adding = choices.find((piece) => pieceKey(piece) === chosen);
    },
  );
  const rows = vendor.stock.map((item, index) =>
    element('div', 'vendor-editor__item', [
      element('strong', 'vendor-editor__name', [stockName(state, item.piece)]),
      stepper(text('vendor_price'), item.price, 0, HIGHEST_PRICE, (price) =>
        changeItem(index, { price }),
      ),
      stepper(text('vendor_left'), item.left, 0, LARGEST_STOCK, (left) =>
        changeItem(index, { left }),
      ),
      selectList(
        text('vendor_after'),
        [
          { value: '', label: text('vendor_after_always') },
          ...Object.values(state.quests).map((quest) => ({
            value: quest.id,
            label: text('vendor_after_quest', { name: quest.name }),
          })),
        ],
        item.after ?? '',
        (after) => {
          const { after: _, ...rest } = item;
          save({
            stock: vendor.stock.map((each, at) =>
              at === index ? (after ? { ...rest, after } : rest) : each,
            ),
          });
        },
      ),
      textButton('text-button text-button--danger', text('foes_remove'), () =>
        changeItem(index, null),
      ),
    ]),
  );
  return element('div', 'vendor-editor', [
    field(text('vendor_name'), name),
    field(text('vendor_says'), says),
    faceEditor(vendorPortrait(vendor), vendor.portrait !== undefined, (portrait) => {
      const { portrait: _, ...rest } = vendor;
      store.dispatch({
        type: 'saveVendor',
        map: map.id,
        vendor: portrait ? { ...rest, portrait } : rest,
      });
    }),
    closes,
    ...(rows.length > 0 ? rows : [element('p', 'field__hint', [text('vendor_empty')])]),
    element('div', 'map-toolbar__actions', [
      picker,
      textButton('text-button', text('vendor_add'), () => {
        if (adding) {
          save({
            stock: [...vendor.stock, { piece: adding, price: pieceValue(state, adding), left: 1 }],
          });
        }
      }),
    ]),
    element('div', 'map-toolbar__actions', [
      textButton('text-button text-button--danger', text('vendor_remove'), () => {
        onRemoved();
        store.dispatch({ type: 'removeVendor', map: map.id, vendor: vendor.id });
      }),
    ]),
  ]);
}
