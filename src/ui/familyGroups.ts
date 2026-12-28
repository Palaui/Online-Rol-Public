import { text } from '../content/text/texts.ts';
import type { Family } from '../core/families/families.ts';
import { element, textButton } from './dom.ts';
import type { TreeLink } from './familyTree.ts';
import { stepper } from './formControls.ts';

export interface Member {
  readonly id: string;
  readonly family: string | null;
  readonly rarity: number;
  readonly links: readonly TreeLink[];
  readonly row: HTMLElement;
  readonly node: () => HTMLElement;
}

export function raritySpan(members: readonly Member[]): string {
  if (members.length === 0) {
    return text('family_empty');
  }
  const rarities = members.map((member) => member.rarity);
  const lowest = Math.min(...rarities);
  const highest = Math.max(...rarities);
  return lowest === highest
    ? text('family_rarity', { value: lowest })
    : text('family_rarities', { from: lowest, to: highest });
}

type FamilyReveal = (family: Family, upTo: number) => void;

export function revealControl(family: Family, members: readonly Member[], onReveal: FamilyReveal) {
  const rarities = members.map((member) => member.rarity);
  let upTo = rarities.length > 0 ? Math.min(...rarities) : 0;
  const reveal = textButton('text-button', text('family_reveal'), () => onReveal(family, upTo));
  return element('div', 'family__reveal', [
    stepper(text('family_reveal_up_to'), upTo, 0, 6, (value) => {
      upTo = value;
    }),
    reveal,
    element('p', 'field__hint', [text('family_reveal_hint')]),
  ]);
}
