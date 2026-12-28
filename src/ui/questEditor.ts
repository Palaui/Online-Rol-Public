import { text } from '../content/text/texts.ts';
import { LONGEST_SAYING } from '../core/map/people.ts';
import {
  byMainOrder,
  LAST_MAIN_NUMBER,
  LONGEST_QUEST_DESCRIPTION,
  LONGEST_QUEST_NAME,
  MOST_REQUIRED_QUESTS,
  MOST_REWARD_CHOICES,
  MOST_REWARD_PIECES,
  type Quest,
  type QuestRewards,
} from '../core/quests/quests.ts';
import { LONGEST_STEP_TEXT, MOST_QUEST_STEPS, type QuestStep } from '../core/quests/steps.ts';
import {
  FACTIONS,
  type Faction,
  GUILD_RANKS,
  LARGEST_SHIFT,
  type ReputationShift,
} from '../core/reputation/reputation.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import type { Place } from '../core/world/places.ts';
import { checkFromValue, checkOptions, checkValue } from './checkChoices.ts';
import { anyPiece } from './chestPanel.ts';
import { element, textButton } from './dom.ts';
import { field, selectList, textInput } from './formControls.ts';
import { openLivePanel } from './livePanel.ts';
import { factionName } from './reputationText.ts';
import { stockName } from './vendorEditor.ts';

const GIVER_JOIN = '|';

function giversOf(state: GameState, place: Place) {
  return place.maps.flatMap((map) =>
    (state.maps[map]?.people ?? []).map((person) => ({
      value: `${map}${GIVER_JOIN}${person.id}`,
      label: `${person.name} · ${state.maps[map]?.name ?? ''}`,
    })),
  );
}

function freshId(state: GameState): string {
  let number = Object.keys(state.quests).length + 1;
  while (`quest_${number}` in state.quests) {
    number += 1;
  }
  return `quest_${number}`;
}

export function newQuest(store: Store, root: HTMLElement, place: Place): void {
  const state = store.getState();
  const [first] = giversOf(state, place);
  if (!first) {
    return;
  }
  const [map = '', person = ''] = first.value.split(GIVER_JOIN);
  const quest: Quest = {
    id: freshId(state),
    name: text('quest_new_name'),
    description: '',
    giver: { map, person },
    reveals: [],
    rewards: { simple: [], choices: [] },
    steps: [],
  };
  store.dispatch({ type: 'saveQuest', quest });
  openQuestEditor(root, store, quest.id, place);
}

function pieceList(
  state: GameState,
  pieces: readonly NewPiece[],
  change: (pieces: readonly NewPiece[]) => void,
): HTMLElement[] {
  const choices = anyPiece(state);
  let adding = choices[0];
  const picker = selectList(
    text('vendor_add'),
    choices.map((piece, index) => ({ value: String(index), label: stockName(state, piece) })),
    '0',
    (chosen) => {
      adding = choices[Number(chosen)];
    },
  );
  const add = textButton('text-button', text('vendor_add'), () => {
    if (adding) {
      change([...pieces, adding]);
    }
  });
  add.disabled = pieces.length >= MOST_REWARD_PIECES;
  return [
    ...pieces.map((piece, index) =>
      element('div', 'vendor-editor__item', [
        element('strong', 'vendor-editor__name', [stockName(state, piece)]),
        textButton('text-button text-button--danger', text('foes_remove'), () =>
          change(pieces.filter((_, at) => at !== index)),
        ),
      ]),
    ),
    element('div', 'map-toolbar__actions', [picker, add]),
  ];
}

function stepRows(
  state: GameState,
  quest: Quest,
  save: (steps: readonly QuestStep[]) => void,
): HTMLElement[] {
  const change = (index: number, step: QuestStep) =>
    save(quest.steps.map((each, at) => (at === index ? step : each)));
  const rows = quest.steps.map((step, index) => {
    const words = element('input', 'input');
    words.value = step.text;
    words.maxLength = LONGEST_STEP_TEXT;
    words.setAttribute('aria-label', text('quest_step_text'));
    words.addEventListener('change', () => {
      if (words.value.trim()) {
        change(index, { ...step, text: words.value.trim() });
      }
    });
    const check = selectList(
      text('quest_step_check'),
      checkOptions(state, step.check),
      checkValue(step.check),
      (value) => {
        const { check: _, ...plain } = step;
        const { or: __, ...alone } = plain;
        const next = checkFromValue(value, step.check);
        change(index, next ? { ...plain, check: next } : alone);
      },
    );
    const or = selectList(
      text('quest_step_or'),
      [
        { value: '', label: text('quest_step_or_none') },
        ...checkOptions(state, step.or).filter((option) => option.value !== ''),
      ],
      checkValue(step.or),
      (value) => {
        const { or: _, ...plain } = step;
        const next = checkFromValue(value, step.or);
        change(index, next ? { ...plain, or: next } : plain);
      },
    );
    or.hidden = step.check === undefined;
    return element('div', 'vendor-editor__item', [
      words,
      check,
      or,
      textButton('text-button text-button--danger', text('foes_remove'), () =>
        save(quest.steps.filter((_, at) => at !== index)),
      ),
    ]);
  });
  let number = quest.steps.length + 1;
  while (quest.steps.some((step) => step.id === `step_${number}`)) {
    number += 1;
  }
  const add = textButton('text-button', text('quest_step_add'), () =>
    save([...quest.steps, { id: `step_${number}`, text: text('quest_step_new') }]),
  );
  add.disabled = quest.steps.length >= MOST_QUEST_STEPS;
  return [
    element('h3', '', [text('quest_steps')]),
    element('p', 'field__hint', [text('quest_steps_hint')]),
    ...rows,
    element('div', 'map-toolbar__actions', [add]),
  ];
}

const MAIN = 'main';
const SIDE = 'side';
const GUILD = 'guild';

function numberInput(label: string, value: number, change: (value: number) => void): HTMLElement {
  const input = element('input', 'input');
  input.type = 'number';
  input.min = '1';
  input.max = String(LAST_MAIN_NUMBER);
  input.value = String(value);
  input.setAttribute('aria-label', label);
  input.addEventListener('change', () => {
    const number = Math.round(Number(input.value));
    if (Number.isInteger(number) && number >= 1 && number <= LAST_MAIN_NUMBER) {
      change(number);
    }
  });
  return field(label, input);
}

function lineFields(
  state: GameState,
  quest: Quest,
  save: (change: Partial<Quest>) => void,
): HTMLElement[] {
  const main = quest.main;
  const nextOrder =
    Math.max(
      0,
      ...Object.values(state.quests).flatMap((each) =>
        each.main?.chapter === 1 ? [each.main.order] : [],
      ),
    ) + 1;
  const line = selectList(
    text('quest_line'),
    [
      { value: SIDE, label: text('quest_line_side') },
      { value: MAIN, label: text('quest_line_main') },
      { value: GUILD, label: text('quest_line_guild') },
    ],
    main ? MAIN : quest.guild !== undefined ? GUILD : SIDE,
    (value) => {
      if (value === MAIN) {
        save({
          main: { chapter: 1, order: Math.min(nextOrder, LAST_MAIN_NUMBER) },
          guild: undefined,
        });
      } else if (value === GUILD) {
        save({ main: undefined, guild: 0 });
      } else {
        save({ main: undefined, guild: undefined });
      }
    },
  );
  const rank = selectList(
    text('quest_guild_rank'),
    GUILD_RANKS.map((name, index) => ({ value: String(index), label: name })),
    String(quest.guild ?? 0),
    (value) => save({ guild: Number(value) }),
  );
  const requires = quest.requires ?? [];
  const toggles = Object.values(state.quests)
    .filter((each) => each.id !== quest.id)
    .sort(byMainOrder)
    .map((each) => {
      const on = requires.includes(each.id);
      const toggle = textButton('choice', each.name, () =>
        save({ requires: on ? requires.filter((id) => id !== each.id) : [...requires, each.id] }),
      );
      toggle.setAttribute('aria-pressed', String(on));
      toggle.disabled = !on && requires.length >= MOST_REQUIRED_QUESTS;
      return toggle;
    });
  return [
    field(text('quest_line'), line),
    ...(main
      ? [
          element('div', 'quest-editor__numbers', [
            numberInput(text('quest_chapter'), main.chapter, (chapter) =>
              save({ main: { ...main, chapter } }),
            ),
            numberInput(text('quest_order'), main.order, (order) =>
              save({ main: { ...main, order } }),
            ),
          ]),
        ]
      : []),
    ...(quest.guild !== undefined
      ? [field(text('quest_guild_rank'), rank, text('quest_guild_hint'))]
      : []),
    field(
      text('quest_requires'),
      element('div', 'look-grants', toggles),
      text('quest_requires_hint'),
    ),
  ];
}

function reputationInputs(quest: Quest, save: (reputation: ReputationShift) => void): HTMLElement {
  const shift = quest.reputation ?? {};
  const change = (faction: Faction, amount: number) => {
    const { [faction]: _, ...rest } = shift;
    save(amount === 0 ? rest : { ...rest, [faction]: amount });
  };
  return element(
    'div',
    'reputation-inputs',
    FACTIONS.map((faction) => {
      const input = element('input', 'input');
      input.type = 'number';
      input.min = String(-LARGEST_SHIFT);
      input.max = String(LARGEST_SHIFT);
      input.step = '5';
      input.value = String(shift[faction] ?? 0);
      input.setAttribute('aria-label', factionName(faction));
      input.addEventListener('change', () => {
        const amount = Math.round(Number(input.value));
        if (Number.isFinite(amount) && Math.abs(amount) <= LARGEST_SHIFT) {
          change(faction, amount);
        }
      });
      return element('label', 'reputation-inputs__row', [
        element('span', '', [factionName(faction)]),
        input,
      ]);
    }),
  );
}

export function openQuestEditor(
  root: HTMLElement,
  store: Store,
  questId: string,
  place: Place,
): void {
  const start = store.getState().quests[questId];
  if (!start) {
    return;
  }
  const save = (change: Partial<Quest>) => {
    const quest = store.getState().quests[questId];
    if (quest) {
      store.dispatch({ type: 'saveQuest', quest: { ...quest, ...change } });
    }
  };
  const saveRewards = (change: Partial<QuestRewards>) => {
    const quest = store.getState().quests[questId];
    if (quest) {
      save({ rewards: { ...quest.rewards, ...change } });
    }
  };
  const name = textInput(start.name, LONGEST_QUEST_NAME, (value) => {
    if (value.trim()) {
      save({ name: value });
    }
  });
  const description = textInput(
    start.description,
    LONGEST_QUEST_DESCRIPTION,
    (value) => save({ description: value }),
    true,
  );
  const thanks = textInput(
    start.thanks ?? '',
    LONGEST_SAYING,
    (value) => {
      const { thanks: _, ...rest } = store.getState().quests[questId] ?? start;
      store.dispatch({
        type: 'saveQuest',
        quest: value.trim() ? { ...rest, thanks: value.trim() } : rest,
      });
    },
    true,
  );
  const fixed = element('div', '', [
    field(text('field_name'), name),
    field(text('quest_description'), description),
    field(text('quest_thanks'), thanks, text('quest_thanks_hint')),
  ]);
  const changing = element('div', '');
  let built = false;
  openLivePanel(root, store, 'vendor-editor', ({ body, title, close }) => {
    const state = store.getState();
    const quest = state.quests[questId];
    if (!quest) {
      close();
      return;
    }
    title.textContent = text('quest_editor_title', { name: quest.name });
    if (!built) {
      body.replaceChildren(fixed, changing);
      built = true;
    }
    const giver = quest.giver ? `${quest.giver.map}${GIVER_JOIN}${quest.giver.person}` : '';
    const reveals = element(
      'div',
      'look-grants',
      Object.values(state.places)
        .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
        .map((each) => {
          const on = quest.reveals.includes(each.id);
          const toggle = textButton('choice', each.name, () =>
            save({
              reveals: on
                ? quest.reveals.filter((id) => id !== each.id)
                : [...quest.reveals, each.id],
            }),
          );
          toggle.setAttribute('aria-pressed', String(on));
          return toggle;
        }),
    );
    const addChoice = textButton('text-button', text('quest_add_choice'), () =>
      saveRewards({ choices: [...quest.rewards.choices, []] }),
    );
    addChoice.disabled = quest.rewards.choices.length >= MOST_REWARD_CHOICES;
    changing.replaceChildren(
      field(
        text('quest_giver'),
        selectList(text('quest_giver'), giversOf(state, place), giver, (value) => {
          const [map = '', person = ''] = value.split(GIVER_JOIN);
          save({ giver: { map, person } });
        }),
      ),
      ...lineFields(state, quest, save),
      field(text('quest_reveals'), reveals, text('quest_reveals_hint')),
      ...stepRows(state, quest, (steps) => save({ steps })),
      field(
        text('quest_reputation'),
        reputationInputs(quest, (reputation) => save({ reputation })),
        text('quest_reputation_hint'),
      ),
      element('h3', '', [text('quest_rewards_simple')]),
      ...pieceList(state, quest.rewards.simple, (simple) => saveRewards({ simple })),
      ...quest.rewards.choices.flatMap((choice, group) => [
        element('h3', '', [text('quest_rewards_choice')]),
        ...pieceList(state, choice, (pieces) =>
          saveRewards({
            choices: quest.rewards.choices.map((each, at) => (at === group ? pieces : each)),
          }),
        ),
        element('div', 'map-toolbar__actions', [
          textButton('text-button text-button--danger', text('quest_remove_choice'), () =>
            saveRewards({ choices: quest.rewards.choices.filter((_, at) => at !== group) }),
          ),
        ]),
      ]),
      element('p', 'field__hint', [text('quest_choice_hint')]),
      element('div', 'map-toolbar__actions', [
        addChoice,
        textButton('text-button text-button--danger', text('quest_delete'), () => {
          store.dispatch({ type: 'deleteQuest', id: questId });
          close();
        }),
      ]),
    );
  });
}
