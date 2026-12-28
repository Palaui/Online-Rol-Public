import { text } from '../content/text/texts.ts';
import { DEFAULT_LOOK } from '../core/character/look.ts';
import { type Person, personOn, tradeOf } from '../core/map/people.ts';
import { personPortrait } from '../core/map/personFace.ts';
import {
  deliverable,
  guildReward,
  type Quest,
  questReady,
  questStatus,
  questsOffered,
  questUnlocked,
} from '../core/quests/quests.ts';
import { stepDone } from '../core/quests/steps.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { Store } from '../core/state/store.ts';
import {
  LONGEST_LINE,
  lineOf,
  openTopics,
  voiceKey,
  voiceOpenToPlayers,
  voiceShown,
} from '../core/talk/voices.ts';
import { button, closeButton, element, textButton } from './dom.ts';
import { tokenSvg } from './lookPanel.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { guildLabel, lockedReasons, mainLabel } from './questEntries.ts';
import { rarityColor } from './rarityColors.ts';

type View =
  | { readonly kind: 'menu' }
  | { readonly kind: 'quest'; readonly id: string }
  | { readonly kind: 'topic'; readonly id: string };

function portrait(person: Person): HTMLElement {
  const frame = element('div', 'dialogue__portrait');
  if (tradeOf(person) === 'board') {
    frame.append(element('span', 'dialogue__board', ['📜']));
    return frame;
  }
  frame.innerHTML = tokenSvg(DEFAULT_LOOK, person.name, personPortrait(person));
  return frame;
}

function goalOf(state: GameState, quest: Quest): string {
  const next = quest.steps.find((step) => !stepDone(state, quest, step));
  return next?.text ?? quest.description.split(/(?<=[.!?])\s/)[0] ?? quest.description;
}

function rewardChip(state: GameState, piece: NewPiece): HTMLElement {
  const made = newPieceFor(state, piece);
  const view = made && describePiece(state, made);
  const icon = element('span', 'fight-loot__icon');
  const name = element('span', '', [view?.name ?? '?']);
  if (view) {
    icon.style.setProperty('--rarity', rarityColor(view.rarity));
    icon.innerHTML = pieceIcon(view);
    name.style.color = rarityColor(view.rarity);
  }
  return element('span', 'dialogue__reward', [icon, name]);
}

function rewardChips(state: GameState, quest: Quest): HTMLElement[] {
  const { simple, choices } = quest.rewards;
  return [
    ...(simple.length > 0
      ? [
          element(
            'div',
            'dialogue__rewards',
            simple.map((piece) => rewardChip(state, piece)),
          ),
        ]
      : []),
    ...choices.map((options) =>
      element('div', 'dialogue__rewards dialogue__rewards--choice', [
        element('span', 'field__hint', [text('dialogue_choose_one')]),
        ...options.map((piece) => rewardChip(state, piece)),
      ]),
    ),
  ];
}

function questMark(state: GameState, quest: Quest): string {
  const status = questStatus(state, quest.id);
  if (status === 'active' && questReady(state, quest)) {
    return '✓';
  }
  if (status === 'active') {
    return '…';
  }
  if (status === null && !questUnlocked(state, quest)) {
    return '🔒';
  }
  return status === 'done' ? '' : '!';
}

function questView(store: Store, state: GameState, quest: Quest, back: () => void): HTMLElement[] {
  const status = questStatus(state, quest.id);
  const missing = status === null ? lockedReasons(state, quest) : [];
  const takeable = state.profile === 'master' || missing.length === 0;
  const guild = guildLabel(quest);
  const gain = guildReward(state, quest);
  const finish = (label: string) =>
    textButton('text-button text-button--primary', label, () =>
      store.dispatch({ type: 'completeQuest', quest: quest.id }),
    );
  const actions =
    status === null
      ? [
          ...(takeable
            ? [
                textButton(
                  'text-button text-button--primary',
                  text(missing.length > 0 ? 'quest_give_anyway' : 'dialogue_accept'),
                  () => {
                    store.dispatch({ type: 'acceptQuest', quest: quest.id });
                    back();
                  },
                ),
              ]
            : []),
          textButton('text-button', text('dialogue_not_now'), back),
        ]
      : [
          ...(state.profile !== 'master' && deliverable(state, quest)
            ? [finish(text('quest_deliver'))]
            : []),
          ...(state.profile === 'master' && status === 'active'
            ? [finish(text('quest_complete'))]
            : []),
          textButton('text-button', text('dialogue_back'), back),
        ];
  return [
    element('article', 'dialogue__quest', [
      element('h3', '', [quest.name]),
      ...(quest.main ? [element('p', 'book__kind', [mainLabel(quest.main)])] : []),
      ...(guild ? [element('p', 'book__kind', [guild])] : []),
      ...missing.map((reason) => element('p', 'field__hint', [reason])),
      element('p', 'dialogue__goal', [
        status === 'done' ? text('quest_offer_done') : `🎯 ${goalOf(state, quest)}`,
      ]),
      ...(status === 'done' && quest.thanks
        ? [element('p', 'dialogue__bubble', [`«${quest.thanks}»`])]
        : []),
      ...(status === 'done' ? [] : rewardChips(state, quest)),
      ...(status !== 'done' && gain > 0
        ? [element('p', 'dialogue__gain', [text('quest_guild_gain', { points: gain })])]
        : []),
      element('div', 'dialogue__options', actions),
    ]),
  ];
}

function masterVoice(store: Store, state: GameState, map: string, person: Person): HTMLElement[] {
  if (state.profile !== 'master' || state.playMode === 'videogame' || tradeOf(person) === 'board') {
    return [];
  }
  const shown = voiceOpenToPlayers(state, map, person.id);
  const said = state.voices[voiceKey(map, person.id)]?.line !== undefined;
  const toggle = textButton('text-button', text(shown ? 'dialogue_hide' : 'dialogue_show'), () =>
    store.dispatch({ type: 'showVoice', map, person: person.id, shown: !shown }),
  );
  return [
    element('div', 'dialogue__master', [
      element('span', 'field__hint', [text(shown ? 'dialogue_shown' : 'dialogue_hidden')]),
      toggle,
      ...(said
        ? [
            textButton('text-button', text('dialogue_said_clear'), () =>
              store.dispatch({ type: 'sayNow', map, person: person.id, line: '' }),
            ),
          ]
        : []),
    ]),
  ];
}

function sayNow(store: Store, map: string, person: string): HTMLElement {
  const input = element('input', 'input');
  input.maxLength = LONGEST_LINE;
  input.placeholder = text('dialogue_say_now');
  input.setAttribute('aria-label', text('dialogue_say_now'));
  const send = () => {
    if (input.value.trim()) {
      store.dispatch({ type: 'sayNow', map, person, line: input.value });
      input.value = '';
    }
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      send();
    }
  });
  return element('div', 'dialogue__say', [
    input,
    textButton('text-button text-button--primary', text('dialogue_say'), send),
  ]);
}

export function openDialogue(
  root: HTMLElement,
  store: Store,
  map: string,
  personId: string,
  more: () => readonly HTMLElement[] = () => [],
): void {
  let view: View = { kind: 'menu' };
  const overlay = element('div', 'catalogue');
  const head = element('header', 'dialogue__head');
  const body = element('div', 'dialogue__body');
  const close = () => {
    stop();
    overlay.remove();
  };
  const state0 = store.getState();
  const masterSays =
    state0.profile === 'master' &&
    state0.playMode !== 'videogame' &&
    personOn(state0, map, personId)?.trade !== 'board'
      ? [sayNow(store, map, personId)]
      : [];
  overlay.append(element('div', 'catalogue__panel dialogue', [head, body, ...masterSays]));
  const go = (next: View) => {
    view = next;
    render();
  };
  const render = () => {
    const state = store.getState();
    const person = personOn(state, map, personId);
    if (!person) {
      close();
      return;
    }
    const board = tradeOf(person) === 'board';
    const shown = board || voiceShown(state, map, person.id);
    head.replaceChildren(
      portrait(person),
      element('div', 'dialogue__who', [
        element('h2', '', [person.name]),
        ...(board ? [] : [element('span', 'field__hint', [text(`trade_${tradeOf(person)}`)])]),
      ]),
      closeButton(text('close'), close),
    );
    const quests = questsOffered(state, { map, person: person.id });
    const topics = shown ? openTopics(state, person) : [];
    const questId = view.kind === 'quest' ? view.id : null;
    const quest = quests.find((each) => each.id === questId);
    const topicId = view.kind === 'topic' ? view.id : null;
    const topic = topics.find((each) => each.id === topicId);
    const words = topic ? topic.text : lineOf(state, map, person);
    const bubble =
      quest === undefined
        ? shown && words
          ? [element('p', 'dialogue__bubble', [`«${words}»`])]
          : shown
            ? []
            : [
                element('p', 'dialogue__bubble dialogue__bubble--hidden', [
                  text('dialogue_master_speaks'),
                ]),
              ]
        : [];
    const back = () => go({ kind: 'menu' });
    const options = quest
      ? questView(store, state, quest, back)
      : [
          element('div', 'dialogue__options', [
            ...quests.map((each) => {
              const done = questStatus(state, each.id) === 'done';
              const locked = questStatus(state, each.id) === null && !questUnlocked(state, each);
              const option = button(
                `text-button dialogue__option${done || locked ? ' dialogue__option--done' : ''}`,
                each.name,
                () => go({ kind: 'quest', id: each.id }),
              );
              option.textContent = done
                ? `✔ ${each.name}`
                : `📜 ${each.name} ${questMark(state, each)}`.trim();
              return option;
            }),
            ...topics.map((each) => {
              const option = button('text-button dialogue__option', each.title, () =>
                go({ kind: 'topic', id: each.id }),
              );
              option.textContent = `💬 ${each.title}`;
              option.setAttribute('aria-pressed', String(each.id === topicId));
              return option;
            }),
            ...more(),
            textButton('text-button dialogue__option', text('dialogue_bye'), close),
          ]),
        ];
    body.replaceChildren(...masterVoice(store, state, map, person), ...bubble, ...options);
  };
  const stop = store.subscribe(render);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
  render();
}
