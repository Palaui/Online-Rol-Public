import { type TextKey, text } from '../content/text/texts.ts';
import { mergeCost } from '../core/gems/gems.ts';
import {
  type CoinExchangeAction,
  coinAccount,
  coinOf,
  type ExchangeProblem,
  exchanging,
} from '../core/state/coinExchange.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { stepper } from './formControls.ts';
import { type DetailRow, detailActions, detailHero, detailSection } from './listDetail.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

const PROBLEMS: Readonly<Record<ExchangeProblem, TextKey>> = {
  not_enough_coins: 'exchange_not_enough',
  no_room: 'exchange_no_room',
  no_coin: 'exchange_no_coin',
  account_short: 'exchange_account_short',
};

let withdrawal = 1;

function action(
  store: Store,
  state: GameState,
  label: string,
  wanted: CoinExchangeAction,
): { readonly button: HTMLElement; readonly problem: string } {
  const outcome = exchanging(state, wanted);
  const go = textButton('text-button text-button--primary', label, () => store.dispatch(wanted));
  go.disabled = !outcome || 'problem' in outcome;
  return {
    button: go,
    problem: outcome && 'problem' in outcome ? text(PROBLEMS[outcome.problem]) : '',
  };
}

function coinName(state: GameState, rarity: number): string {
  const id = coinOf(state, rarity);
  return id ? (state.gems[id]?.name ?? '?') : '?';
}

function coinRow(
  store: Store,
  state: GameState,
  character: string,
  person: string,
  rarity: number,
  slots: readonly number[],
): DetailRow | null {
  const id = coinOf(state, rarity);
  const view = id ? describePiece(state, { kind: 'gem', gem: id }) : null;
  if (!view) {
    return null;
  }
  const row = {
    id: `coin:${rarity}`,
    icon: pieceIcon(view),
    tint: rarityColor(rarity),
    title: view.name,
  };
  const cost = mergeCost(rarity);
  const lower = rarity > 0 ? mergeCost(rarity - 1) : null;
  const tools = [
    ...(cost !== null && coinOf(state, rarity + 1)
      ? [
          action(
            store,
            state,
            text('exchange_merge', { value: cost, into: coinName(state, rarity + 1) }),
            { type: 'mergeCoins', character, person, rarity },
          ),
        ]
      : []),
    ...(lower !== null
      ? [
          action(
            store,
            state,
            text('exchange_split', { value: lower, into: coinName(state, rarity - 1) }),
            { type: 'splitCoin', character, person, slot: slots[0] ?? -1 },
          ),
        ]
      : []),
    action(store, state, text('exchange_deposit_one'), {
      type: 'depositCoins',
      character,
      person,
      slot: slots[0] ?? -1,
    }),
  ];
  return {
    ...row,
    subtitle: text('exchange_held', { value: slots.length }),
    detail: () => [
      detailHero(row, text('exchange_held', { value: slots.length })),
      detailActions(
        tools.map((tool) => tool.button),
        tools.map((tool) => tool.problem).find(Boolean) ?? '',
      ),
    ],
  };
}

function accountRow(store: Store, state: GameState, character: string, person: string): DetailRow {
  const account = coinAccount(state);
  withdrawal = Math.max(1, Math.min(withdrawal, Math.max(1, account)));
  const row = { id: 'account', icon: '🏦', title: text('exchange_account') };
  const all = action(store, state, text('exchange_deposit_all'), {
    type: 'depositCoins',
    character,
    person,
    slot: null,
  });
  const take = () =>
    action(store, state, text('exchange_withdraw', { value: withdrawal }), {
      type: 'withdrawCoins',
      character,
      person,
      amount: withdrawal,
    });
  const holder = element('div', 'exchange__withdraw');
  const drawWithdraw = () => {
    const now = take();
    holder.replaceChildren(
      stepper(text('exchange_amount'), withdrawal, 1, Math.max(1, account), (value) => {
        withdrawal = value;
        drawWithdraw();
      }),
      detailActions([now.button], now.problem),
    );
  };
  drawWithdraw();
  return {
    ...row,
    subtitle: text('exchange_account_sum', { value: account }),
    aside: text('shop_price', { value: account }),
    detail: () => [
      detailHero(row, text('exchange_account_sum', { value: account })),
      detailSection(text('exchange_account_heading'), [
        element('p', '', [text('exchange_account_about')]),
      ]),
      detailActions([all.button], all.problem),
      ...(account > 0 ? [holder] : []),
    ],
  };
}

export function exchangeRows(
  store: Store,
  state: GameState,
  character: string,
  person: string,
): DetailRow[] {
  const being = state.characters[character];
  if (!being) {
    return [];
  }
  const byRarity = new Map<number, number[]>();
  being.bank.forEach((piece, slot) => {
    const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
    if (gem?.type === 'money') {
      byRarity.set(gem.rarity, [...(byRarity.get(gem.rarity) ?? []), slot]);
    }
  });
  const coins = [...byRarity.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([rarity, slots]) => {
      const row = coinRow(store, state, character, person, rarity, slots);
      return row ? [row] : [];
    });
  return [accountRow(store, state, character, person), ...coins];
}
