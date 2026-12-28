import { text } from '../content/text/texts.ts';
import { personOn } from '../core/map/people.ts';
import {
  deliverable,
  guildReward,
  guildWorkAbove,
  isGuildQuest,
  type Quest,
  questReady,
  questStatus,
  questsOffered,
  questUnlocked,
} from '../core/quests/quests.ts';
import { stepDone } from '../core/quests/steps.ts';
import {
  guildRankFloor,
  guildRankName,
  LAST_GUILD_RANK,
  partyGuildRank,
  pointsOf,
} from '../core/reputation/reputation.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import {
  type DetailRow,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { lockedReasons } from './questEntries.ts';
import { rarityColor } from './rarityColors.ts';

const OPEN = 'open';
const ACTIVE = 'active';
const DONE = 'done';

export function guildRankCard(state: GameState): HTMLElement {
  const points = pointsOf(state, 'guilds');
  const rank = partyGuildRank(state);
  const top = rank >= LAST_GUILD_RANK;
  const from = guildRankFloor(rank);
  const to = guildRankFloor(rank + 1);
  const share = top ? 1 : Math.max(0, Math.min(1, (points - from) / Math.max(1, to - from)));
  const fill = element('span', 'guild-rank__fill');
  fill.style.width = `${Math.round(share * 100)}%`;
  return element('div', 'guild-rank', [
    element('span', 'guild-rank__letter', [guildRankName(rank)]),
    element('div', 'guild-rank__text', [
      element('strong', '', [text('guild_rank_title', { rank: guildRankName(rank) })]),
      element('span', 'guild-rank__bar', [fill]),
      element('small', 'guild-rank__hint', [
        top
          ? text('guild_rank_top', { points })
          : text('guild_rank_next', {
              points,
              left: to - points,
              rank: guildRankName(rank + 1),
            }),
      ]),
    ]),
  ]);
}

function rewardLines(state: GameState, pieces: readonly NewPiece[]): HTMLElement[] {
  return pieces.map((piece) => {
    const made = newPieceFor(state, piece);
    const view = made && describePiece(state, made);
    const icon = element('span', 'guild-board__reward-icon');
    if (view) {
      icon.innerHTML = pieceIcon(view);
    }
    const name = element('span', '', [view?.name ?? '?']);
    if (view) {
      name.style.color = rarityColor(view.rarity);
    }
    return element('li', 'guild-board__reward', [icon, name]);
  });
}

function stepsOf(state: GameState, quest: Quest): HTMLElement {
  return element(
    'ul',
    'ld__facts',
    quest.steps.map((step) =>
      element('li', '', [`${stepDone(state, quest, step) ? '☑' : '☐'} ${step.text}`]),
    ),
  );
}

function tabOf(state: GameState, quest: Quest): string {
  const status = questStatus(state, quest.id);
  return status === 'done' ? DONE : status === 'active' ? ACTIVE : OPEN;
}

export function openGuildBoard(root: HTMLElement, store: Store, map: string, board: string): void {
  openListDetail(root, store, 'guild-board', (state, { tab }) => {
    const person = personOn(state, map, board);
    if (!person) {
      return null;
    }
    const quests = questsOffered(state, { map, person: board })
      .filter(isGuildQuest)
      .sort((a, b) => (a.guild ?? 0) - (b.guild ?? 0) || a.name.localeCompare(b.name, 'ca'));
    const shown = quests.filter((quest) => tabOf(state, quest) === tab);
    const teaser: DetailRow[] =
      tab === OPEN && state.profile !== 'master' && guildWorkAbove(state)
        ? [
            {
              id: 'more',
              icon: '🔒',
              title: text('guild_board_more'),
              subtitle: text('guild_board_more_hint'),
              dim: true,
              detail: () => [
                detailHero({ icon: '🔒', title: text('guild_board_more') }, ''),
                detailSection(text('guild_board_brief'), [
                  element('p', '', [text('guild_board_more_about')]),
                ]),
                guildRankCard(state),
              ],
            },
          ]
        : [];
    const rows: DetailRow[] = shown.map((quest) => {
      const status = questStatus(state, quest.id);
      const reasons = status === null ? lockedReasons(state, quest) : [];
      const locked = status === null && !questUnlocked(state, quest);
      const ready = status === 'active' && questReady(state, quest);
      const gain = guildReward(state, quest);
      const letter = guildRankName(quest.guild ?? 0);
      const next = quest.steps.find((step) => !stepDone(state, quest, step));
      const row = { id: quest.id, icon: letter, title: quest.name };
      return {
        ...row,
        subtitle:
          status === 'done'
            ? text('quest_done')
            : status === 'active'
              ? ready
                ? text('quest_ready')
                : (next?.text ?? '')
              : locked
                ? text('guild_board_locked', { rank: letter })
                : text('quest_guild_gain', { points: gain }),
        ...(ready ? { mark: '⭐' } : locked ? { mark: '🔒' } : {}),
        dim: locked,
        detail: () => {
          const takeable = state.profile === 'master' || !locked;
          const actions = [
            ...(status === null && takeable
              ? [
                  textButton(
                    'text-button text-button--primary',
                    text(locked ? 'quest_give_anyway' : 'guild_board_take'),
                    () => store.dispatch({ type: 'acceptQuest', quest: quest.id }),
                  ),
                ]
              : []),
            ...(status === 'active' && state.profile !== 'master' && deliverable(state, quest)
              ? [
                  textButton('text-button text-button--primary', text('quest_deliver'), () =>
                    store.dispatch({ type: 'completeQuest', quest: quest.id }),
                  ),
                ]
              : []),
            ...(status === 'active' && state.profile === 'master'
              ? [
                  textButton('text-button text-button--primary', text('quest_complete'), () =>
                    store.dispatch({ type: 'completeQuest', quest: quest.id }),
                  ),
                ]
              : []),
          ];
          const { simple, choices } = quest.rewards;
          return [
            detailHero(row, text('quest_guild_label', { rank: letter }), letter),
            ...(quest.description
              ? [detailSection(text('guild_board_brief'), [element('p', '', [quest.description])])]
              : []),
            ...(quest.steps.length > 0
              ? [detailSection(text('quest_steps'), [stepsOf(state, quest)])]
              : []),
            ...(status === 'done'
              ? [
                  detailSection(text('quest_done'), [
                    element('p', '', [
                      quest.thanks ? `«${quest.thanks}»` : text('quest_offer_done'),
                    ]),
                  ]),
                ]
              : [
                  detailSection(text('quest_rewards'), [
                    element('ul', 'ld__facts', [
                      ...rewardLines(state, simple),
                      ...(gain > 0
                        ? [
                            element('li', 'guild-board__gain', [
                              text('quest_guild_gain', { points: gain }),
                            ]),
                          ]
                        : []),
                    ]),
                    ...choices.flatMap((choice) => [
                      element('p', 'field__hint', [text('dialogue_choose_one')]),
                      element('ul', 'ld__facts', rewardLines(state, choice)),
                    ]),
                  ]),
                ]),
            detailActions(actions, reasons.join(' ')),
          ];
        },
      };
    });
    const count = (id: string) => quests.filter((quest) => tabOf(state, quest) === id).length;
    return {
      title: person.name,
      head: [guildRankCard(state)],
      tabs: [
        { id: OPEN, label: text('guild_board_open'), count: count(OPEN) },
        { id: ACTIVE, label: text('guild_board_active'), count: count(ACTIVE) },
        { id: DONE, label: text('guild_board_done'), count: count(DONE) },
      ],
      rows: [...rows, ...teaser],
      empty: text(
        tab === DONE
          ? 'guild_board_none_done'
          : tab === ACTIVE
            ? 'guild_board_none_active'
            : 'guild_board_none',
      ),
    };
  });
}
