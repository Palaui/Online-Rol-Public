import { text } from '../content/text/texts.ts';
import { element } from './dom.ts';
import { openSheet } from './sheetMenu.ts';

interface Credit {
  readonly what: 'credits_art' | 'credits_sounds';
  readonly who: string;
  readonly licence: string;
  readonly link: string;
}

const CREDITS: readonly Credit[] = [
  {
    what: 'credits_art',
    who: '2-Minute Tabletop',
    licence: 'CC BY-NC 4.0',
    link: 'https://creativecommons.org/licenses/by-nc/4.0/',
  },
  {
    what: 'credits_sounds',
    who: 'Kenney',
    licence: 'CC0 1.0',
    link: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
];

function anchor(label: string, href: string): HTMLElement {
  const link = element('a', 'credits__link', [label]);
  link.setAttribute('href', href);
  link.setAttribute('target', '_blank');
  link.setAttribute('rel', 'noopener');
  return link;
}

export function openCredits(root: HTMLElement): void {
  openSheet(root, text('credits_title'), [
    element(
      'ul',
      'credits',
      CREDITS.map((credit) =>
        element('li', 'credits__item', [
          element('strong', '', [credit.who]),
          element('span', '', [` · ${text(credit.what)} · `]),
          anchor(credit.licence, credit.link),
        ]),
      ),
    ),
    element('p', 'field__hint', [text('credits_hint')]),
  ]);
}
