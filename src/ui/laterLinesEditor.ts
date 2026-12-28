import { text } from '../content/text/texts.ts';
import type { BattleMap } from '../core/map/battleMap.ts';
import {
  type LaterLine,
  LONGEST_SAYING,
  MOST_LATER_LINES,
  type Person,
} from '../core/map/people.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { selectList } from './formControls.ts';

type LineKind = 'decision' | 'quest' | 'step';

function kindOf(line: LaterLine): LineKind {
  if ('quest' in line) {
    return line.step === undefined ? 'quest' : 'step';
  }
  return 'decision';
}

export function laterLinesEditor(store: Store, map: BattleMap, person: Person): HTMLElement {
  const state = store.getState();
  const decisions = Object.values(state.decisions);
  const quests = Object.values(state.quests).sort((a, b) => a.name.localeCompare(b.name, 'ca'));
  const lines = person.later ?? [];
  const saveLines = (next: readonly LaterLine[]) => {
    const { later: _, ...rest } = person;
    store.dispatch({
      type: 'savePerson',
      map: map.id,
      person: next.length > 0 ? { ...rest, later: next } : rest,
    });
  };
  const swap = (at: number, line: LaterLine) =>
    saveLines(lines.map((each, which) => (which === at ? line : each)));
  const firstDecision = (says: string): LaterLine | null => {
    const decision = decisions[0];
    return decision ? { decision: decision.id, option: decision.options[0]?.id ?? '', says } : null;
  };
  const firstQuest = (says: string, withStep: boolean): LaterLine | null => {
    const quest = quests[0];
    if (!quest) {
      return null;
    }
    const step = quest.steps[0]?.id;
    return withStep && step !== undefined
      ? { quest: quest.id, step, says }
      : { quest: quest.id, says };
  };
  const questFields = (line: Extract<LaterLine, { quest: string }>, at: number) => [
    selectList(
      text('person_later_quest'),
      quests.map((each) => ({ value: each.id, label: each.name })),
      line.quest,
      (id) => {
        const step = state.quests[id]?.steps[0]?.id;
        swap(
          at,
          line.step !== undefined && step !== undefined
            ? { quest: id, step, says: line.says }
            : { quest: id, says: line.says },
        );
      },
    ),
    ...(line.step === undefined
      ? []
      : [
          selectList(
            text('person_later_step'),
            (state.quests[line.quest]?.steps ?? []).map((step) => ({
              value: step.id,
              label: step.text,
            })),
            line.step,
            (step) => swap(at, { ...line, step }),
          ),
        ]),
  ];
  const decisionFields = (line: Extract<LaterLine, { decision: string }>, at: number) => [
    selectList(
      text('person_later_decision'),
      decisions.map((each) => ({ value: each.id, label: each.question.slice(0, 60) })),
      line.decision,
      (id) =>
        swap(at, {
          ...line,
          decision: id,
          option: decisions.find((each) => each.id === id)?.options[0]?.id ?? '',
        }),
    ),
    selectList(
      text('person_later_option'),
      (decisions.find((each) => each.id === line.decision)?.options ?? []).map((option) => ({
        value: option.id,
        label: option.text.slice(0, 60),
      })),
      line.option,
      (option) => swap(at, { ...line, option }),
    ),
  ];
  const rows = lines.map((line, at) => {
    const says = element('textarea', 'input input--area');
    says.value = line.says;
    says.maxLength = LONGEST_SAYING;
    says.addEventListener('change', () => {
      if (says.value.trim()) {
        swap(at, { ...line, says: says.value.trim() });
      }
    });
    const kind = selectList(
      text('person_later_when'),
      (['decision', 'quest', 'step'] as const).map((value) => ({
        value,
        label: text(`person_later_when_${value}`),
      })),
      kindOf(line),
      (value) => {
        const next =
          value === 'decision' ? firstDecision(line.says) : firstQuest(line.says, value === 'step');
        if (next) {
          swap(at, next);
        }
      },
    );
    return element('div', 'person-topic', [
      kind,
      ...('quest' in line ? questFields(line, at) : decisionFields(line, at)),
      says,
      textButton('text-button text-button--danger', text('person_later_remove'), () =>
        saveLines(lines.filter((_, which) => which !== at)),
      ),
    ]);
  });
  const add = textButton('text-button', text('person_later_add'), () => {
    const line = firstDecision(person.says ?? '…') ?? firstQuest(person.says ?? '…', false);
    if (line) {
      saveLines([...lines, line]);
    }
  });
  add.disabled =
    (decisions.length === 0 && quests.length === 0) || lines.length >= MOST_LATER_LINES;
  return element('div', 'person-topics', [...rows, add]);
}
