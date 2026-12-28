import { text } from '../content/text/texts.ts';
import { guildUnlocks } from '../core/reputation/guildUnlocks.ts';
import { familyWeaponRank } from '../core/reputation/rankRewards.ts';
import { GUILD_RANKS, guildRankName, partyGuildRank } from '../core/reputation/reputation.ts';

const RECENT_LINES = 6;

import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { stockName } from './vendorEditor.ts';

function showRankUp(root: HTMLElement, state: GameState, rankName: string): void {
  const rank = GUILD_RANKS.indexOf(rankName as (typeof GUILD_RANKS)[number]);
  const unlocks = guildUnlocks(state, rank);
  const overlay = element('div', 'catalogue rank-up');
  const close = () => overlay.remove();
  overlay.append(
    element('div', 'catalogue__panel rank-up__panel', [
      element('span', 'rank-up__crest', [rankName]),
      element('h2', 'rank-up__title', [text('rank_up_title', { rank: rankName })]),
      element('p', 'rank-up__lead', [text('rank_up_lead')]),
      element('div', 'rank-up__unlocks', [
        element('strong', '', [text('rank_up_quests')]),
        unlocks.quests.length > 0
          ? element(
              'ul',
              'rank-up__list',
              unlocks.quests.map((quest) => element('li', '', [`📜 ${quest.name}`])),
            )
          : element('p', 'field__hint', [text('rank_up_none')]),
      ]),
      ...(unlocks.goods.length > 0
        ? [
            element('div', 'rank-up__unlocks', [
              element('strong', '', [text('rank_up_goods')]),
              element(
                'ul',
                'rank-up__list',
                unlocks.goods.map((item) =>
                  element('li', '', [`🛒 ${stockName(state, item.piece)}`]),
                ),
              ),
            ]),
          ]
        : []),
      ...(familyWeaponRank(rank)
        ? [element('p', 'rank-up__lead', [text('rank_up_family_weapon')])]
        : []),
      textButton('text-button text-button--primary rank-up__ok', text('rank_up_ok'), close),
    ]),
  );
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
}

export function watchRankUps(root: HTMLElement, store: Store): void {
  let rank = partyGuildRank(store.getState());
  store.subscribe(() => {
    const state = store.getState();
    const now = partyGuildRank(state);
    const climbed = now > rank;
    rank = now;
    const told = state.log
      .slice(-RECENT_LINES)
      .some((entry) => entry.kind === 'guild_rank_up' && entry.params.rank === guildRankName(now));
    if (climbed && told) {
      showRankUp(root, state, guildRankName(now));
    }
  });
}
