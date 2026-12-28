import { type TextKey, text } from '../content/text/texts.ts';
import type { Look } from '../core/character/look.ts';
import {
  CLOTHES,
  CREATURES,
  type Creature,
  defaultFace,
  HAIR_COLOURS,
  PERSON_PARTS,
  type PersonFace,
  type PersonPart,
  type Portrait,
  SKINS,
} from '../core/character/portrait.ts';
import { portraitShapes } from '../core/character/portraitShapes.ts';
import { button, element } from './dom.ts';
import { field } from './formControls.ts';
import { portraitSvg } from './portraitSvg.ts';

const SWATCHES: Partial<Readonly<Record<PersonPart, Readonly<Record<string, string>>>>> = {
  skin: SKINS,
  hairColour: HAIR_COLOURS,
  clothes: CLOTHES,
};

const PART_ORDER: readonly PersonPart[] = [
  'skin',
  'hair',
  'hairColour',
  'beard',
  'ears',
  'headwear',
  'mark',
  'clothes',
];

function miniature(portrait: Portrait): string {
  return (
    '<svg viewBox="-60 -60 120 120" aria-hidden="true">' +
    '<circle r="56" fill="#1a1612"/><circle r="50" fill="#e9dcc0"/>' +
    `<clipPath id="mini"><circle r="50"/></clipPath><g clip-path="url(#mini)">${portraitSvg(portraitShapes(portrait), 50)}</g>` +
    '</svg>'
  );
}

function optionName(part: PersonPart | 'creature', option: string): string {
  return text(`portrait_${part}_${option}` as TextKey);
}

type FaceLock = (part: PersonPart, option: string) => Look | null;
type FaceOffer = (part: PersonPart) => readonly string[];

const EVERY_OPTION: FaceOffer = (part) => PERSON_PARTS[part];

function personChoices(
  face: PersonFace,
  part: PersonPart,
  pick: (portrait: Portrait) => void,
  lockOf: FaceLock,
  master: boolean,
  offered: FaceOffer,
): HTMLElement {
  const grid = element('div', 'look-panel__grid');
  const swatches = SWATCHES[part];
  const owned = offered(part);
  const shown = master ? (PERSON_PARTS[part] as readonly string[]) : owned;
  grid.replaceChildren(
    ...shown.map((option) => {
      const chosen = { ...face, [part]: option } as PersonFace;
      const choice = button(
        swatches ? 'look-panel__swatch' : 'look-panel__choice',
        optionName(part, option),
        () => pick(chosen),
      );
      if (swatches) {
        choice.style.setProperty('--swatch', swatches[option] ?? '');
        choice.style.setProperty('--shine', swatches[option] ?? '');
      } else {
        choice.innerHTML = miniature(chosen);
      }
      choice.setAttribute('aria-pressed', String(face[part] === option));
      if (!owned.includes(option)) {
        const lock = lockOf(part, option);
        choice.classList.add('look-panel__choice--locked');
        choice.disabled = lock === null;
        if (lock) {
          choice.title = text('portrait_locked', { name: lock.name });
        }
      }
      return choice;
    }),
  );
  return field(text(`portrait_${part}` as TextKey), grid);
}

export function portraitFields(
  portrait: Portrait,
  key: string,
  foe: boolean,
  pick: (portrait: Portrait) => void,
  lockOf: FaceLock = () => null,
  master = true,
  offered: FaceOffer = EVERY_OPTION,
): HTMLElement[] {
  const fields: HTMLElement[] = [];
  if (foe) {
    const grid = element('div', 'look-panel__grid');
    const person = portrait.kind === 'person' ? portrait : defaultFace(key);
    const kinds: readonly (Creature | 'person')[] = ['person', ...CREATURES];
    grid.replaceChildren(
      ...kinds.map((kind) => {
        const chosen: Portrait = kind === 'person' ? person : { kind: 'creature', creature: kind };
        const choice = button(
          'look-panel__choice',
          kind === 'person' ? text('portrait_person') : optionName('creature', kind),
          () => pick(chosen),
        );
        choice.innerHTML = miniature(chosen);
        choice.setAttribute(
          'aria-pressed',
          String(
            kind === 'person'
              ? portrait.kind === 'person'
              : portrait.kind === 'creature' && portrait.creature === kind,
          ),
        );
        return choice;
      }),
    );
    fields.push(field(text('portrait_creature'), grid));
  }
  if (portrait.kind === 'person') {
    for (const part of PART_ORDER) {
      fields.push(personChoices(portrait, part, pick, lockOf, master, offered));
    }
  }
  return fields;
}
