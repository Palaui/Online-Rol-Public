import { type TextKey, text } from '../content/text/texts.ts';
import { DEFAULT_LOOK } from '../core/character/look.ts';
import { vendorPortrait } from '../core/map/personFace.ts';
import { guildRankName } from '../core/reputation/reputation.ts';
import type { StockItem, StockPiece, Vendor } from '../core/shops/shops.ts';
import {
  buyingPrice,
  coinValue,
  rankReached,
  shopClosed,
  stockOpen,
  type TradeProblem,
} from '../core/shops/shops.ts';
import type { GameState, Piece } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import { tradeFor, vendorWithin } from '../core/state/shops.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { guildRankCard } from './guildBoard.ts';
import {
  ALL_FILTER,
  type DetailRow,
  type DetailTab,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { lookPreview, tokenSvg } from './lookPanel.ts';
import { mountIconHtml, mountSummary } from './mountView.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece, type PieceView } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';
import { stockName } from './vendorEditor.ts';

export const PROBLEM_KEYS: Readonly<Record<TradeProblem, TextKey>> = {
  not_enough_coins: 'shop_not_enough_coins',
  no_room: 'shop_no_room',
  no_change: 'shop_no_change',
  not_for_sale: 'shop_not_for_sale',
  worthless: 'shop_worthless',
  not_hurt: 'heal_not_hurt',
  not_bigger: 'shop_not_bigger',
  already_known: 'shop_already_known',
  already_owned: 'shop_already_owned',
  closed: 'shop_closed',
  rank: 'shop_rank',
  food_bag_full: 'found_why_food',
};

const BUY = 'buy';
const SELL = 'sell';

const SHELVES = ['gems', 'weapons', 'items', 'looks', 'rumours'] as const;
type Shelf = (typeof SHELVES)[number];

const SHELF_KEYS: Readonly<Record<Shelf, TextKey>> = {
  gems: 'shop_shelf_gems',
  weapons: 'shop_shelf_weapons',
  items: 'shop_shelf_items',
  looks: 'shop_shelf_looks',
  rumours: 'shop_shelf_rumours',
};

const STOCK_ICONS: Readonly<Record<'bag' | 'look' | 'rumour', string>> = {
  bag: '🎒',
  look: '✨',
  rumour: '💬',
};

function shelfOf(state: GameState, piece: StockPiece): Shelf {
  switch (piece.kind) {
    case 'weapon':
      return 'weapons';
    case 'gem':
      return state.gems[piece.gem]?.type === 'consumable' ? 'items' : 'gems';
    case 'look':
      return 'looks';
    case 'rumour':
      return 'rumours';
    default:
      return 'items';
  }
}

function viewOf(state: GameState, piece: StockPiece): PieceView | null {
  if (piece.kind !== 'gem' && piece.kind !== 'weapon' && piece.kind !== 'device') {
    return null;
  }
  const made = newPieceFor(state, piece);
  return made ? describePiece(state, made) : null;
}

function iconOf(state: GameState, view: PieceView | null, piece: StockPiece): string {
  if (view) {
    return pieceIcon(view);
  }
  const look = piece.kind === 'look' ? state.looks[piece.look] : undefined;
  if (look) {
    return lookPreview(look);
  }
  const mount = piece.kind === 'mount' ? state.mounts[piece.mount] : undefined;
  if (mount) {
    return mountIconHtml(mount.icon);
  }
  return piece.kind === 'bag' || piece.kind === 'look' || piece.kind === 'rumour'
    ? STOCK_ICONS[piece.kind]
    : '❔';
}

function about(view: PieceView | null): HTMLElement[] {
  if (!view) {
    return [];
  }
  return [
    ...(view.description
      ? [detailSection(text('detail_about'), [element('p', '', [view.description])])]
      : []),
    ...(view.details.length > 0
      ? [
          detailSection(text('detail_does'), [
            element(
              'ul',
              'ld__facts',
              view.details.map((line) => element('li', '', [line])),
            ),
          ]),
        ]
      : []),
  ];
}

function kindOf(state: GameState, view: PieceView | null, piece: StockPiece): string {
  if (view) {
    return view.kindLabel;
  }
  const look = piece.kind === 'look' ? state.looks[piece.look] : undefined;
  if (look) {
    return text(`look_kind_${look.kind}`);
  }
  return piece.kind === 'rumour' ? text('shop_shelf_rumours') : text('shop_shelf_items');
}

function problemOf(trade: ReturnType<typeof tradeFor>): string {
  return trade && 'problem' in trade ? text(PROBLEM_KEYS[trade.problem]) : '';
}

function stockNote(
  state: GameState,
  being: { readonly bank: readonly unknown[] },
  item: StockItem,
): string {
  if (item.left <= 0) {
    return text('shop_sold_out');
  }
  if (item.piece.kind === 'bag') {
    return text('shop_bag_note', { from: being.bank.length, to: item.piece.slots });
  }
  if (item.piece.kind === 'gem' && state.gems[item.piece.gem]?.type === 'food') {
    return text('shop_food_note', {
      used: state.foodBag.filter((piece) => piece !== null).length,
      total: state.foodBag.length,
    });
  }
  const mount = item.piece.kind === 'mount' ? state.mounts[item.piece.mount] : undefined;
  if (mount) {
    return mountSummary(mount, 0);
  }
  return text('shop_left', { value: item.left });
}

function sellerWords(seller: Vendor): HTMLElement[] {
  const topics = seller.topics ?? [];
  const words = element('p', 'shop-panel__says', seller.says ? [`«${seller.says}»`] : []);
  let chosen: string | null = null;
  const options = topics.map((each) => {
    const option = button('text-button dialogue__option', each.title, () => {
      chosen = chosen === each.id ? null : each.id;
      const said = topics.find((topic) => topic.id === chosen)?.text ?? seller.says;
      words.replaceChildren(said ? `«${said}»` : '');
      for (const other of options) {
        other.setAttribute('aria-pressed', String(other === option && chosen !== null));
      }
    });
    option.textContent = `💬 ${each.title}`;
    option.setAttribute('aria-pressed', 'false');
    return option;
  });
  return [
    ...(seller.says || topics.length > 0 ? [words] : []),
    ...(options.length > 0 ? [element('div', 'shop-panel__topics', options)] : []),
  ];
}

export function openShop(root: HTMLElement, store: Store, character: string, vendor: string): void {
  openListDetail(root, store, 'shop-panel', (state, { tab, filter }) => {
    const seller = vendorWithin(state, character, vendor);
    const being = state.characters[character];
    if (!seller || !being) {
      return null;
    }
    const coins = being.bank.reduce((sum, piece) => sum + coinValue(state, piece), 0);
    const master = state.profile === 'master';
    const open = seller.stock.flatMap((item, index) =>
      stockOpen(state, item) && (master || rankReached(state, item)) ? [{ item, index }] : [],
    );
    const above =
      !master && seller.stock.some((item) => stockOpen(state, item) && !rankReached(state, item));
    const teaser: DetailRow[] = above
      ? [
          {
            id: 'more',
            icon: '🔒',
            title: text('shop_more'),
            subtitle: text('shop_more_hint'),
            dim: true,
            detail: () => [
              detailHero({ icon: '🔒', title: text('shop_more') }, ''),
              detailSection(text('detail_about'), [element('p', '', [text('shop_more_about')])]),
              guildRankCard(state),
            ],
          },
        ]
      : [];
    const sellable = being.bank.flatMap((piece, slot) =>
      piece && coinValue(state, piece) === 0 && buyingPrice(state, piece) > 0
        ? [{ piece, slot }]
        : [],
    );
    const shelves = SHELVES.filter((shelf) =>
      open.some(({ item }) => shelfOf(state, item.piece) === shelf),
    );
    const filters: DetailTab[] = [
      { id: ALL_FILTER, label: text('shop_shelf_all'), count: open.length },
      ...shelves.map((shelf) => ({
        id: shelf,
        label: text(SHELF_KEYS[shelf]),
        count: open.filter(({ item }) => shelfOf(state, item.piece) === shelf).length,
      })),
    ];
    const face = element('span', 'shop-panel__face');
    face.innerHTML = tokenSvg(DEFAULT_LOOK, seller.name, vendorPortrait(seller));
    const head = [
      element('div', 'shop-panel__seller', [
        face,
        ...sellerWords(seller),
        element('span', 'shop-panel__coins', [
          element('small', 'shop-panel__purse-who', [being.name]),
          element('strong', 'shop-panel__purse-sum', [text('shop_price', { value: coins })]),
        ]),
      ]),
      ...(shopClosed(state, seller)
        ? [element('p', 'ld__note', [`🌙 ${text('shop_closed')}`])]
        : []),
      ...(seller.stock.some((item) => item.rank !== undefined) ? [guildRankCard(state)] : []),
    ];
    const buyRows: DetailRow[] = open
      .filter(({ item }) => filter === ALL_FILTER || shelfOf(state, item.piece) === filter)
      .map(({ item, index }) => {
        const view = viewOf(state, item.piece);
        const trade =
          item.left > 0
            ? tradeFor(state, { type: 'buyFromVendor', character, vendor, item: index })
            : null;
        const needs = item.rank !== undefined && !rankReached(state, item) ? item.rank : null;
        const lock = needs === null ? '' : text('shop_rank_needed', { rank: guildRankName(needs) });
        const problem = lock || (item.left > 0 ? problemOf(trade) : text('shop_sold_out'));
        const look = item.piece.kind === 'look' ? state.looks[item.piece.look] : undefined;
        const name = view ? view.name : (look?.name ?? stockName(state, item.piece));
        const tint = view ? rarityColor(view.rarity) : undefined;
        const short = item.price > coins;
        const row = {
          id: `buy:${index}`,
          icon: iconOf(state, view, item.piece),
          ...(tint ? { tint } : {}),
          title: name,
        };
        return {
          ...row,
          subtitle:
            lock ||
            [kindOf(state, view, item.piece), stockNote(state, being, item)]
              .filter(Boolean)
              .join(' · '),
          ...(needs === null ? {} : { mark: '🔒' }),
          aside: text('shop_price', { value: item.price }),
          ...(short ? { asideClass: 'ld__aside--short' } : {}),
          dim: item.left <= 0 || needs !== null,
          detail: () => {
            const act = textButton(
              'text-button text-button--primary',
              text('shop_buy_for', { value: item.price }),
              () => store.dispatch({ type: 'buyFromVendor', character, vendor, item: index }),
            );
            act.disabled = !trade || 'problem' in trade;
            return [
              detailHero(row, kindOf(state, view, item.piece)),
              ...about(view),
              detailSection(text('detail_stock'), [
                element('p', '', [stockNote(state, being, item)]),
              ]),
              detailActions([act], act.disabled ? problem : ''),
            ];
          },
        };
      });
    const sellRows: DetailRow[] = sellable.map(
      ({ piece, slot }: { piece: Piece; slot: number }) => {
        const view = describePiece(state, piece);
        const price = buyingPrice(state, piece);
        const trade = tradeFor(state, { type: 'sellToVendor', character, vendor, slot });
        const row = {
          id: `sell:${slot}`,
          icon: view ? pieceIcon(view) : '❔',
          ...(view ? { tint: rarityColor(view.rarity) } : {}),
          title: view?.name ?? '?',
        };
        return {
          ...row,
          subtitle: view?.kindLabel ?? '',
          aside: text('shop_price', { value: price }),
          detail: () => {
            const act = textButton(
              'text-button text-button--primary',
              text('shop_sell_for', { value: price }),
              () => store.dispatch({ type: 'sellToVendor', character, vendor, slot }),
            );
            act.disabled = !trade || 'problem' in trade;
            return [
              detailHero(row, view?.kindLabel ?? ''),
              ...about(view),
              detailActions([act], act.disabled ? problemOf(trade) : ''),
            ];
          },
        };
      },
    );
    return {
      title: seller.name,
      head,
      tabs: [
        { id: BUY, label: text('shop_for_sale'), count: open.length },
        { id: SELL, label: text('shop_to_sell'), count: sellable.length },
      ],
      ...(tab === SELL ? {} : { filters }),
      rows: tab === SELL ? sellRows : [...buyRows, ...(filter === ALL_FILTER ? teaser : [])],
      empty: text(tab === SELL ? 'shop_nothing_to_sell' : 'vendor_empty'),
    };
  });
}
