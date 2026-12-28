import { type TextKey, text } from '../content/text/texts.ts';
import { building, nextUpgrade } from '../core/home/home.ts';
import { HOME_ROOMS, type HomeRoom, homeLevel, ROOM_LEVELS } from '../core/home/homeLevels.ts';
import { homeRewardRank } from '../core/reputation/rankRewards.ts';
import { guildRankName, partyGuildRank } from '../core/reputation/reputation.ts';
import { coinValue } from '../core/shops/shops.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import {
  type DetailRow,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { PROBLEM_KEYS } from './shopPanel.ts';

const ROOM_TEXTS: Readonly<Record<HomeRoom, readonly TextKey[]>> = {
  storage: [
    'home_does_storage_1',
    'home_does_storage_2',
    'home_does_storage_3',
    'home_does_storage_4',
    'home_does_storage_5',
  ],
  forge: [
    'home_does_forge_1',
    'home_does_forge_2',
    'home_does_forge_3',
    'home_does_forge_4',
    'home_does_forge_5',
  ],
  alchemy: [
    'home_does_alchemy_1',
    'home_does_alchemy_2',
    'home_does_alchemy_3',
    'home_does_alchemy_4',
    'home_does_alchemy_5',
  ],
  jewellery: [
    'home_does_jewellery_1',
    'home_does_jewellery_2',
    'home_does_jewellery_3',
    'home_does_jewellery_4',
  ],
  garden: ['home_does_garden_1', 'home_does_garden_2', 'home_does_garden_3'],
  kitchen: ['home_does_kitchen_1', 'home_does_kitchen_2', 'home_does_kitchen_3'],
};

export const ROOM_ICONS: Readonly<Record<HomeRoom, string>> = {
  storage: '📦',
  forge: '⚒️',
  alchemy: '⚗️',
  jewellery: '💍',
  garden: '🌸',
  kitchen: '🍲',
};

export function doesText(room: HomeRoom, level: number): string {
  const key = ROOM_TEXTS[room][level - 1];
  return key ? text(key) : '';
}

export function openHomeBook(root: HTMLElement, store: Store, character: string): void {
  openListDetail(root, store, 'home-book', (state) => {
    const being = state.characters[character];
    if (!being) {
      return null;
    }
    const coins = being.bank.reduce((sum, piece) => sum + coinValue(state, piece), 0);
    const rows: DetailRow[] = HOME_ROOMS.map((room) => {
      const level = homeLevel(state, room);
      const upgrade = nextUpgrade(state, room);
      const row = {
        id: room,
        icon: ROOM_ICONS[room],
        title: text(`home_room_${room}`),
      };
      const levelText = text('home_level', { level, top: ROOM_LEVELS[room] });
      if (!upgrade) {
        return {
          ...row,
          subtitle: levelText,
          aside: text('home_complete'),
          detail: () => [
            detailHero(row, levelText),
            detailSection(text('home_now'), [element('p', '', [doesText(room, level)])]),
          ],
        };
      }
      const action = { type: 'buildHome', character, room } as const;
      const trade = building(state, action);
      const rankShort = partyGuildRank(state) < upgrade.rank && !upgrade.earned;
      const go = textButton(
        'text-button text-button--primary',
        text(upgrade.earned ? 'home_install' : 'home_buy', { level: upgrade.level }),
        () => store.dispatch(action),
      );
      go.disabled = !trade || 'problem' in trade;
      const rewardRank = homeRewardRank(room, upgrade.level);
      const reward =
        !upgrade.earned && rewardRank !== null && partyGuildRank(state) < rewardRank
          ? [
              element('p', 'field__hint', [
                text('home_rank_reward', { rank: guildRankName(rewardRank) }),
              ]),
            ]
          : [];
      const note = rankShort
        ? text('home_needs_rank', { rank: guildRankName(upgrade.rank) })
        : trade && 'problem' in trade
          ? text(PROBLEM_KEYS[trade.problem])
          : '';
      return {
        ...row,
        subtitle: levelText,
        aside: upgrade.earned ? text('home_earned') : text('shop_price', { value: upgrade.price }),
        ...(!upgrade.earned && upgrade.price > coins ? { asideClass: 'ld__aside--short' } : {}),
        detail: () => [
          detailHero(row, levelText),
          ...(level > 0
            ? [detailSection(text('home_now'), [element('p', '', [doesText(room, level)])])]
            : []),
          detailSection(text('home_next', { level: upgrade.level }), [
            element('p', '', [doesText(room, upgrade.level)]),
            ...reward,
          ]),
          detailActions([go], note),
        ],
      };
    });
    return {
      title: text('home_book'),
      head: [
        element('p', 'home-book__intro', [text('home_book_intro')]),
        element('span', 'shop-panel__coins', [
          element('small', 'shop-panel__purse-who', [being.name]),
          element('strong', 'shop-panel__purse-sum', [text('shop_price', { value: coins })]),
        ]),
      ],
      rows,
      empty: '',
    };
  });
}
