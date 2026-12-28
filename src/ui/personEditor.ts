import { text } from '../content/text/texts.ts';
import type { BattleMap } from '../core/map/battleMap.ts';
import {
  HIGHEST_HEAL_PRICE,
  LONGEST_PERSON_NAME,
  LONGEST_PERSON_NOTE,
  LONGEST_SAYING,
  PERSON_TRADES,
  type Person,
  type PersonTrade,
  tradeOf,
} from '../core/map/people.ts';
import { personPortrait } from '../core/map/personFace.ts';
import type { Store } from '../core/state/store.ts';
import {
  LONGEST_TOPIC_TEXT,
  LONGEST_TOPIC_TITLE,
  MOST_TOPICS,
  type Topic,
} from '../core/talk/topics.ts';
import { DAY_PARTS, type DayPart } from '../core/world/sun.ts';
import { element, textButton } from './dom.ts';
import { faceEditor } from './faceEditor.ts';
import { choices, field, selectList, stepper, toggles } from './formControls.ts';
import { laterLinesEditor } from './laterLinesEditor.ts';
import { twoTaps } from './twoTaps.ts';

function topicsEditor(store: Store, map: BattleMap, person: Person): HTMLElement {
  const state = store.getState();
  const topics = person.topics ?? [];
  const saveTopics = (next: readonly Topic[]) => {
    const { topics: _, ...rest } = person;
    store.dispatch({
      type: 'savePerson',
      map: map.id,
      person: next.length > 0 ? { ...rest, topics: next } : rest,
    });
  };
  const change = (index: number, update: Partial<Topic> | null) =>
    saveTopics(
      topics.flatMap((topic, at) => {
        if (at !== index) {
          return [topic];
        }
        if (update === null) {
          return [];
        }
        const next = { ...topic, ...update };
        if (next.after === '') {
          const { after: __, ...plain } = next;
          return [plain];
        }
        return [next];
      }),
    );
  const rows = topics.map((topic, index) => {
    const title = element('input', 'input');
    title.value = topic.title;
    title.maxLength = LONGEST_TOPIC_TITLE;
    title.setAttribute('aria-label', text('person_topic_title'));
    title.addEventListener('change', () =>
      change(index, { title: title.value.trim() || topic.title }),
    );
    const words = element('textarea', 'input input--area');
    words.value = topic.text;
    words.maxLength = LONGEST_TOPIC_TEXT;
    words.setAttribute('aria-label', text('person_topic_text'));
    words.addEventListener('change', () =>
      change(index, { text: words.value.trim() || topic.text }),
    );
    return element('div', 'person-topic', [
      title,
      words,
      selectList(
        text('person_topic_after'),
        [
          { value: '', label: text('person_topic_always') },
          ...Object.values(state.quests).map((quest) => ({
            value: quest.id,
            label: text('vendor_after_quest', { name: quest.name }),
          })),
        ],
        topic.after ?? '',
        (after) => change(index, { after }),
      ),
      textButton('text-button text-button--danger', text('foes_remove'), () => change(index, null)),
    ]);
  });
  const add = textButton('text-button', text('person_topic_add'), () =>
    saveTopics([
      ...topics,
      { id: `topic_${Date.now()}`, title: text('person_topic_title'), text: '…' },
    ]),
  );
  add.disabled = topics.length >= MOST_TOPICS;
  return element('div', 'person-topics', [
    ...rows,
    add,
    ...(add.disabled
      ? [element('p', 'field__hint', [text('person_topics_full', { value: MOST_TOPICS })])]
      : []),
  ]);
}

export function renderPersonEditor(
  store: Store,
  map: BattleMap,
  person: Person,
  onRemoved: () => void,
): HTMLElement {
  const save = (change: Partial<Person>) =>
    store.dispatch({ type: 'savePerson', map: map.id, person: { ...person, ...change } });
  const name = element('input', 'input');
  name.value = person.name;
  name.maxLength = LONGEST_PERSON_NAME;
  name.addEventListener('change', () => save({ name: name.value }));
  const note = element('textarea', 'input input--area');
  note.value = person.note;
  note.maxLength = LONGEST_PERSON_NOTE;
  note.addEventListener('change', () => save({ note: note.value }));
  const says = element('textarea', 'input input--area');
  says.value = person.says ?? '';
  says.maxLength = LONGEST_SAYING;
  says.addEventListener('change', () => {
    const { says: _, ...rest } = person;
    store.dispatch({
      type: 'savePerson',
      map: map.id,
      person: says.value.trim() ? { ...rest, says: says.value.trim() } : rest,
    });
  });
  const waits = element('textarea', 'input input--area');
  waits.value = person.waits ?? '';
  waits.maxLength = LONGEST_SAYING;
  waits.addEventListener('change', () => {
    const { waits: _, ...rest } = person;
    store.dispatch({
      type: 'savePerson',
      map: map.id,
      person: waits.value.trim() ? { ...rest, waits: waits.value.trim() } : rest,
    });
  });
  return element('div', 'vendor-editor', [
    field(text('person_name'), name),
    field(
      text('person_trade'),
      selectList(
        text('person_trade'),
        PERSON_TRADES.map((trade) => ({ value: trade, label: text(`trade_${trade}`) })),
        tradeOf(person),
        (trade) => save({ trade: trade as PersonTrade }),
      ),
      text('person_trade_hint'),
    ),
    faceEditor(personPortrait(person), person.portrait !== undefined, (portrait) => {
      const { portrait: _, ...rest } = person;
      store.dispatch({
        type: 'savePerson',
        map: map.id,
        person: portrait ? { ...rest, portrait } : rest,
      });
    }),
    field(text('person_note'), note, text('person_note_hint')),
    field(text('person_says'), says, text('person_says_hint')),
    field(text('person_waits'), waits, text('person_waits_hint')),
    field(text('person_later'), laterLinesEditor(store, map, person), text('person_later_hint')),
    field(text('person_topics'), topicsEditor(store, map, person), text('person_topics_hint')),
    field(
      text('person_reveals'),
      toggles(
        Object.values(store.getState().places).map((place) => ({
          value: place.id,
          label: place.name,
          content: place.name,
        })),
        person.reveals ?? [],
        (reveals) => {
          const { reveals: _, ...rest } = person;
          store.dispatch({
            type: 'savePerson',
            map: map.id,
            person: reveals.length > 0 ? { ...rest, reveals } : rest,
          });
        },
      ),
      text('person_reveals_hint'),
    ),
    field(
      text('person_hours'),
      selectList(
        text('person_hours'),
        DAY_PARTS.map((each) => ({ value: each, label: text(`person_hours_${each}`) })),
        person.hours ?? 'any',
        (chosen) => {
          const { hours: _, ...rest } = person;
          store.dispatch({
            type: 'savePerson',
            map: map.id,
            person: chosen === 'any' ? rest : { ...rest, hours: chosen as DayPart },
          });
        },
      ),
      text('person_hours_hint'),
    ),
    field(
      text('person_heal_price'),
      stepper(text('person_heal_price'), person.healPrice, 0, HIGHEST_HEAL_PRICE, (healPrice) =>
        save({ healPrice }),
      ),
      text('person_heal_hint'),
    ),
    field(
      text('person_unfixes'),
      choices(
        [
          { value: true, label: text('choice_yes'), content: text('choice_yes') },
          { value: false, label: text('choice_no'), content: text('choice_no') },
        ],
        person.unfixes,
        (unfixes) => save({ unfixes }),
      ),
      text('person_unfixes_hint'),
    ),
    field(
      text('person_exchanges'),
      choices(
        [
          { value: true, label: text('choice_yes'), content: text('choice_yes') },
          { value: false, label: text('choice_no'), content: text('choice_no') },
        ],
        person.exchanges === true,
        (exchanges) => {
          const { exchanges: _, ...rest } = person;
          store.dispatch({
            type: 'savePerson',
            map: map.id,
            person: exchanges ? { ...rest, exchanges: true } : rest,
          });
        },
      ),
      text('person_exchanges_hint'),
    ),
    ...((person.challenges?.length ?? 0) > 0
      ? [
          element('p', 'field__hint', [
            text('person_challenges', {
              names: (person.challenges ?? []).map((each) => each.name).join(', '),
            }),
          ]),
        ]
      : []),
    element('div', 'map-toolbar__actions', [
      twoTaps(text('person_remove'), () => {
        onRemoved();
        store.dispatch({ type: 'removePerson', map: map.id, person: person.id });
      }),
    ]),
  ]);
}
