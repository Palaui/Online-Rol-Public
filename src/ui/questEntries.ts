import { text } from '../content/text/texts.ts';
import { personOn } from '../core/map/people.ts';
import {
  byMainOrder,
  currentMainQuest,
  guildOpen,
  isGuildQuest,
  type MainOrder,
  type Quest,
  questReady,
  questStatus,
  questsMissing,
  questUnlocked,
} from '../core/quests/quests.ts';
import { stepChecks, stepDone, stepsDone, ticked } from '../core/quests/steps.ts';
import { guildRankFloor, guildRankName } from '../core/reputation/reputation.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { EntryContent, EntryContext } from './bookEntries.ts';
import type { BookTab } from './bookTabs.ts';
import { button, element, textButton } from './dom.ts';
import { giverFace } from './faceBadge.ts';
import { describePiece } from './piecePresenter.ts';
import { goToPlace } from './placeCatalogue.ts';
import { rarityName } from './rarityColors.ts';

export function questGiverName(state: GameState, quest: Quest): string {
  if (!quest.giver) {
    return '';
  }
  const { map, person } = quest.giver;
  const who = personOn(state, map, person)?.name ?? '';
  const where = Object.values(state.places).find((place) => place.maps.includes(map))?.name;
  return where ? `${who} (${where})` : who;
}

export function giverLine(state: GameState, quest: Quest): string | null {
  return quest.giver ? text('quest_given_by', { name: questGiverName(state, quest) }) : null;
}

export function readyBanner(state: GameState, quest: Quest): string {
  return quest.giver
    ? text('quest_banner_ready', { name: questGiverName(state, quest) })
    : text('quest_banner_ready_alone');
}

export function giverMini(state: GameState, quest: Quest): HTMLElement {
  const face = element('span', 'mini-face');
  face.innerHTML = giverFace(state, quest);
  return face;
}

export function visibleQuests(state: GameState): Quest[] {
  const order = (quest: Quest) => {
    const status = questStatus(state, quest.id);
    return status === 'active' ? 0 : status === 'done' ? 1 : 2;
  };
  return Object.values(state.quests)
    .filter((quest) => state.profile === 'master' || questStatus(state, quest.id) !== null)
    .sort((a, b) =>
      a.main || b.main
        ? Number(!a.main) - Number(!b.main) || byMainOrder(a, b)
        : order(a) - order(b) || a.name.localeCompare(b.name, 'ca'),
    );
}

export function mainLabel(main: MainOrder): string {
  return text('quest_main_label', { chapter: main.chapter, order: main.order });
}

function lockedText(missing: readonly Quest[]): string {
  return text('quest_locked', { names: missing.map((quest) => quest.name).join(', ') });
}

export function guildLabel(quest: Quest): string | null {
  return quest.guild === undefined
    ? null
    : text('quest_guild_label', { rank: guildRankName(quest.guild) });
}

function guildNeedsText(quest: Quest): string {
  const rank = quest.guild ?? 0;
  return text('quest_guild_needs', { rank: guildRankName(rank), points: guildRankFloor(rank) });
}

export function lockedReasons(state: GameState, quest: Quest): string[] {
  const missing = questsMissing(state, quest);
  return [
    ...(missing.length > 0 ? [lockedText(missing)] : []),
    ...(guildOpen(state, quest) ? [] : [guildNeedsText(quest)]),
  ];
}

function kindLabel(state: GameState, quest: Quest): string {
  const kind = quest.main ? mainLabel(quest.main) : guildLabel(quest);
  return kind ? `${kind} · ${statusLabel(state, quest)}` : statusLabel(state, quest);
}

function statusLabel(state: GameState, quest: Quest): string {
  const status = questStatus(state, quest.id);
  if (status === 'active' && questReady(state, quest)) {
    return text('quest_ready');
  }
  if (status === null && !questUnlocked(state, quest)) {
    return text('quest_locked_short');
  }
  const label = text(
    status === 'active' ? 'quest_active' : status === 'done' ? 'quest_done' : 'quest_open',
  );
  return status === 'active' && quest.steps.length > 0
    ? `${label} · ${stepsDone(state, quest)}/${quest.steps.length}`
    : label;
}

function questIcon(state: GameState, quest: Quest): string {
  if (questStatus(state, quest.id) === 'done') {
    return '✔';
  }
  if (questReady(state, quest)) {
    return '⭐';
  }
  return questStatus(state, quest.id) === null && !questUnlocked(state, quest) ? '🔒' : '📜';
}

function stepList(
  state: GameState,
  quest: Quest,
  onTick?: (step: string, done: boolean) => void,
): HTMLElement[] {
  if (quest.steps.length === 0) {
    return [];
  }
  const finished = questStatus(state, quest.id) === 'done';
  return [
    element('h3', '', [text('quest_steps')]),
    element(
      'ul',
      'quest-steps',
      quest.steps.map((step) => {
        const done = finished || stepDone(state, quest, step);
        const auto =
          stepChecks(step).length > 0 &&
          !finished &&
          done &&
          !ticked(state, quest.id).includes(step.id);
        const label = `${done ? '☑' : '☐'} ${step.text}`;
        const item = element('li', `quest-steps__step${done ? ' quest-steps__step--done' : ''}`, [
          onTick && !finished && !auto
            ? textButton('quest-steps__tick', label, () => onTick(step.id, !done))
            : label,
          ...(onTick && step.check && !finished
            ? [element('small', '', [text('quest_step_auto')])]
            : []),
        ]);
        return item;
      }),
    ),
  ];
}

function questRow(state: GameState, quest: Quest, open: () => void): HTMLElement {
  const next = currentMainQuest(state)?.id === quest.id;
  const locked = questStatus(state, quest.id) === null && !questUnlocked(state, quest);
  const row = button(
    `catalogue__entry${next ? ' catalogue__entry--current' : ''}${locked ? ' catalogue__entry--hidden' : ''}`,
    quest.name,
    open,
  );
  const guild = guildLabel(quest);
  const facts = [
    ...(quest.main ? [mainLabel(quest.main)] : []),
    ...(guild ? [guild] : []),
    statusLabel(state, quest),
    ...(quest.giver && !guild ? [questGiverName(state, quest)] : []),
  ];
  row.append(
    element('span', 'catalogue__icon catalogue__mark', [questIcon(state, quest)]),
    element('span', 'catalogue__text', [
      element('strong', '', [next ? text('quest_next_name', { name: quest.name }) : quest.name]),
      element('small', '', [facts.join(' · ')]),
    ]),
  );
  return row;
}

export type QuestGroup = 'main' | 'guild' | 'side';

const QUEST_GROUPS: readonly QuestGroup[] = ['main', 'guild', 'side'];

const QUEST_GROUP_OF_TITLE = {
  quests_main: 'main',
  quests_guild: 'guild',
  quests_side: 'side',
} as const;

export function questGroup(quest: Quest): QuestGroup {
  return quest.main ? 'main' : isGuildQuest(quest) ? 'guild' : 'side';
}

export function questTabs(state: GameState): BookTab[] {
  const quests = visibleQuests(state);
  return QUEST_GROUPS.map((group) => ({
    id: group,
    label: text(`quest_tab_${group}`),
    count: quests.filter((quest) => questGroup(quest) === group).length,
  }));
}

export function questLists(
  state: GameState,
  open: (quest: Quest) => void,
  shows: (group: QuestGroup) => boolean = () => true,
): HTMLElement[] {
  const quests = visibleQuests(state);
  const list = (
    titleKey: 'quests_main' | 'quests_guild' | 'quests_side',
    shown: readonly Quest[],
  ) =>
    shown.length === 0 || !shows(QUEST_GROUP_OF_TITLE[titleKey])
      ? []
      : [
          element('div', 'catalogue__section', [element('h3', '', [text(titleKey)])]),
          element(
            'div',
            'catalogue__list',
            shown.map((quest) => questRow(state, quest, () => open(quest))),
          ),
        ];
  return [
    ...list(
      'quests_main',
      quests.filter((quest) => quest.main),
    ),
    ...list(
      'quests_guild',
      quests.filter((quest) => !quest.main && isGuildQuest(quest)),
    ),
    ...list(
      'quests_side',
      quests.filter((quest) => !quest.main && !isGuildQuest(quest)),
    ),
  ];
}

export function nextStepText(state: GameState, quest: Quest): string | null {
  return quest.steps.find((step) => !stepDone(state, quest, step))?.text ?? null;
}

function pieceLine(state: GameState, piece: NewPiece): HTMLElement {
  const made = newPieceFor(state, piece);
  const view = made && describePiece(state, made);
  return element('li', '', [view ? rarityName(view.name, view.rarity) : '?']);
}

function rewardLists(state: GameState, quest: Quest): HTMLElement[] {
  const { simple, choices } = quest.rewards;
  return [
    element('h3', '', [text('quest_rewards')]),
    ...(simple.length > 0
      ? [
          element('p', 'field__hint', [text('quest_rewards_simple')]),
          element(
            'ul',
            'book__facts',
            simple.map((piece) => pieceLine(state, piece)),
          ),
        ]
      : []),
    ...choices.flatMap((choice) => [
      element('p', 'field__hint', [text('quest_rewards_choice')]),
      element(
        'ul',
        'book__facts',
        choice.map((piece) => pieceLine(state, piece)),
      ),
    ]),
  ];
}

function masterTools(context: EntryContext, quest: Quest): HTMLElement[] {
  const { store, state } = context;
  const status = questStatus(state, quest.id);
  return [
    ...(status === null
      ? [
          textButton(
            'text-button',
            text(questUnlocked(state, quest) ? 'quest_give' : 'quest_give_anyway'),
            () => store.dispatch({ type: 'acceptQuest', quest: quest.id }),
          ),
        ]
      : []),
    ...(status !== 'done'
      ? [
          textButton('text-button text-button--primary', text('quest_complete'), () =>
            store.dispatch({ type: 'completeQuest', quest: quest.id }),
          ),
        ]
      : []),
  ];
}

export function questEntry(context: EntryContext, id: string): EntryContent {
  const { state, isMaster, store, brush } = context;
  const quest = state.quests[id];
  if (!quest) {
    return { title: '?', badge: '', actions: () => [], render: () => [] };
  }
  const giverPlace = quest.giver
    ? Object.values(state.places).find((place) => place.maps.includes(quest.giver?.map ?? ''))
    : undefined;
  const leading = quest.reveals.flatMap((place) => {
    const shown = state.places[place];
    return shown && (isMaster || shown.discovered) ? [shown] : [];
  });
  const leads = leading.map((place) => place.name).join(', ');
  const onMap = [...(giverPlace ? [giverPlace] : []), ...leading]
    .filter((place, index, all) => all.indexOf(place) === index)
    .filter((place) => isMaster || place.discovered)
    .map((place) =>
      textButton('text-button', `📍 ${place.name}`, () => goToPlace(store, brush, place)),
    );
  const giver = giverLine(state, quest);
  return {
    title: quest.name,
    badge: giverFace(state, quest),
    actions: () => [],
    render: () => [
      ...(questStatus(state, quest.id) === 'done'
        ? [element('p', 'quest-banner quest-banner--done', [text('quest_banner_done')])]
        : questReady(state, quest)
          ? [element('p', 'quest-banner', [readyBanner(state, quest)])]
          : []),
      element('p', 'book__kind', [kindLabel(state, quest)]),
      ...(isMaster && questStatus(state, quest.id) === null && !questUnlocked(state, quest)
        ? lockedReasons(state, quest).map((reason) => element('p', 'field__hint', [reason]))
        : []),
      element('ul', 'book__facts', [
        ...(giver ? [element('li', 'book__giver', [giverMini(state, quest), giver])] : []),
        ...(leads ? [element('li', '', [text('quest_leads_to', { places: leads })])] : []),
      ]),
      ...(onMap.length > 0 ? [element('div', 'book__tools', onMap)] : []),
      element('p', '', [quest.description]),
      ...stepList(
        state,
        quest,
        isMaster
          ? (step, done) => store.dispatch({ type: 'tickQuestStep', quest: quest.id, step, done })
          : undefined,
      ),
      ...rewardLists(state, quest),
      ...(isMaster ? [element('div', 'book__tools', masterTools(context, quest))] : []),
    ],
  };
}
