import { text } from '../content/text/texts.ts';
import { BEHAVIOURS } from '../core/families/behaviourKinds.ts';
import { CREATURE_KINDS, creatureKindOf } from '../core/families/creatureKinds.ts';
import {
  FAMILY_COLOURS,
  type Family,
  type FamilyDraft,
  type FamilyKind,
  familiesOf,
  familyProblems,
} from '../core/families/families.ts';
import { LONGEST_DESCRIPTION, LONGEST_NAME } from '../core/gems/editing.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, escapedHtml, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { choices, field, textInput, toggles } from './formControls.ts';
import { problemText } from './problemText.ts';

const PALETTE: readonly string[] = [
  '#e5736b',
  '#f0a35e',
  '#e6d36a',
  '#7cc47a',
  '#5fb8c9',
  '#6f8de0',
  '#a87fd6',
  '#d683b3',
  '#a0a6b5',
];

function familyColour(colour: number): string {
  return PALETTE[colour] ?? PALETTE[PALETTE.length - 1] ?? '#a0a6b5';
}

export function familyBadge(family: Family | null): string {
  const initial = family ? escapedHtml(family.name.charAt(0).toUpperCase()) : '·';
  const colour = family ? familyColour(family.colour) : '#5b6070';
  return `<span class="family-badge" style="--family:${colour}" aria-hidden="true">${initial}</span>`;
}

export function familyChoices(
  state: GameState,
  kind: FamilyKind,
  selected: string | null,
  onChoose: (family: string | null) => void,
): HTMLElement {
  const families = Object.values(familiesOf(state, kind)).sort((a, b) =>
    a.name.localeCompare(b.name, 'ca'),
  );
  return choices<string | null>(
    [
      { value: null, label: text('family_none'), content: text('family_none') },
      ...families.map((family) => ({
        value: family.id as string | null,
        label: family.name,
        content: `${familyBadge(family)}<span>${escapedHtml(family.name)}</span>`,
        color: familyColour(family.colour),
      })),
    ],
    selected,
    onChoose,
  );
}

export function openFamilyEditor(
  root: HTMLElement,
  store: Store,
  kind: FamilyKind,
  id?: string,
): void {
  const existing = id === undefined ? undefined : familiesOf(store.getState(), kind)[id];
  let draft: FamilyDraft = existing ?? { name: '', colour: 0, description: '' };
  const panel = openPanel(
    root,
    text(existing ? 'family_edit' : 'family_new'),
    () => store.dispatch({ type: 'saveFamily', kind, family: draft, id }),
    id === undefined
      ? undefined
      : { copies: 0, onDelete: () => store.dispatch({ type: 'deleteFamily', kind, id }) },
  );
  const refresh = () =>
    panel.say(
      existing || draft.name ? familyBadge({ ...draft, id: id ?? '' }) : '',
      familyProblems(draft).map((problem) => problemText(problem)),
    );
  const change = (next: Partial<FamilyDraft>) => {
    draft = { ...draft, ...next };
    refresh();
  };
  const name = textInput(draft.name, LONGEST_NAME, (value) => change({ name: value }));
  name.setAttribute('aria-label', text('field_name'));
  const description = textInput(
    draft.description,
    LONGEST_DESCRIPTION,
    (value) => change({ description: value }),
    true,
  );
  description.setAttribute('aria-label', text('field_description'));
  const colours = choices(
    Array.from({ length: FAMILY_COLOURS }, (_, colour) => ({
      value: colour,
      label: text('family_colour', { value: colour + 1 }),
      content: '●',
      color: familyColour(colour),
    })),
    draft.colour,
    (colour) => change({ colour }),
  );
  const minds = element('div', 'family-behaviours');
  const drawMinds = () => {
    minds.replaceChildren(
      toggles(
        BEHAVIOURS.map((behaviour) => ({
          value: behaviour,
          label: text(`behaviour_${behaviour}`),
          content: text(`behaviour_${behaviour}`),
        })),
        draft.behaviours ?? [],
        (behaviours) => {
          change({ behaviours });
          drawMinds();
        },
      ),
      ...(draft.behaviours
        ? [
            textButton('text-button', text('behaviour_by_arms'), () => {
              const { behaviours: _, ...rest } = draft;
              draft = rest;
              refresh();
              drawMinds();
            }),
          ]
        : [element('small', 'field__hint', [text('behaviour_by_arms_hint')])]),
    );
  };
  drawMinds();
  panel.body.append(
    field(text('field_name'), name),
    field(text('field_colour'), element('div', 'family-colours', [colours])),
    field(text('field_description'), description),
    ...(kind === 'monster'
      ? [
          field(
            text('field_creature'),
            choices(
              CREATURE_KINDS.map((creature) => ({
                value: creature,
                label: text(`creature_${creature}`),
                content: text(`creature_${creature}`),
              })),
              creatureKindOf(draft),
              (creature) => change({ creature }),
            ),
            text('creature_hint'),
          ),
          field(text('behaviours_title'), minds, text('behaviours_hint')),
        ]
      : []),
    ...(existing ? [element('small', 'field__hint', [text('family_delete_hint')])] : []),
  );
  refresh();
  name.focus();
}
