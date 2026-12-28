import { text } from '../content/text/texts.ts';
import { LOOK_KINDS, type Look } from '../core/character/look.ts';
import { craftLevel } from '../core/home/jewellery.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { EntryContent, EntryContext } from './bookEntries.ts';
import { button, element, textButton } from './dom.ts';
import { openLookEditor } from './lookEditor.ts';
import { lookPreview } from './lookPanel.ts';

export function visibleLooks(state: GameState): Look[] {
  const owned = new Set(Object.values(state.characters).flatMap((each) => each.owned ?? []));
  return Object.values(state.looks)
    .filter((look) => state.profile === 'master' || owned.has(look.id))
    .sort(
      (a, b) =>
        LOOK_KINDS.indexOf(a.kind) - LOOK_KINDS.indexOf(b.kind) ||
        a.name.localeCompare(b.name, 'ca'),
    );
}

export function whereFrom(state: GameState, look: Look): string[] {
  if (look.reward) {
    const name =
      look.reward.kind === 'monster'
        ? state.monsters[look.reward.id]?.name
        : state.places[look.reward.id]?.name;
    return [
      text(look.reward.kind === 'monster' ? 'look_reward_monster' : 'look_reward_place', {
        name: name ?? '?',
      }),
    ];
  }
  const sellers = Object.values(state.maps).flatMap((map) =>
    map.vendors.flatMap((vendor) =>
      vendor.stock
        .filter((item) => item.piece.kind === 'look' && item.piece.look === look.id)
        .map((item) =>
          text('look_sold_by', { name: vendor.name, map: map.name, price: item.price }),
        ),
    ),
  );
  const crafted =
    look.craft === undefined
      ? []
      : look.kind === 'room'
        ? [text('look_crafted_room')]
        : [text('look_crafted', { level: craftLevel(look.craft) })];
  return sellers.length > 0 || crafted.length > 0
    ? [...crafted, ...sellers]
    : [text('look_not_sold')];
}

function ownersOf(state: GameState, look: Look): string[] {
  return Object.values(state.characters)
    .filter((each) => each.owned?.includes(look.id))
    .map((each) => each.name);
}

export function lookRow(state: GameState, look: Look, onOpen: () => void): HTMLElement {
  const row = button('catalogue__entry', look.name, onOpen);
  const icon = element('span', 'catalogue__icon');
  icon.innerHTML = lookPreview(look);
  row.append(
    icon,
    element('span', 'catalogue__text', [
      element('strong', '', [look.name]),
      element('small', '', [
        [
          text(`look_kind_${look.kind}`),
          ...(state.profile === 'master' ? whereFrom(state, look) : []),
        ].join(' · '),
      ]),
    ]),
  );
  return row;
}

export function lookEntry(context: EntryContext, id: string): EntryContent {
  const { root, store, state, isMaster } = context;
  const look = state.looks[id];
  if (!look) {
    return { title: '?', badge: '', actions: () => [], render: () => [] };
  }
  const owners = ownersOf(state, look);
  return {
    title: look.name,
    badge: `<span class="book__icon">${lookPreview(look)}</span>`,
    actions: () => {
      if (!isMaster) {
        return [];
      }
      const change = button('round-button catalogue__edit', text('edit', { name: look.name }), () =>
        openLookEditor(root, store, look.id),
      );
      change.textContent = '✎';
      return [change];
    },
    render: () => [
      element('p', 'book__kind', [text(`look_kind_${look.kind}`)]),
      element('ul', 'book__facts', [
        ...whereFrom(state, look).map((line) => element('li', '', [line])),
        element('li', '', [
          owners.length > 0
            ? text('look_owned_by', { names: owners.join(', ') })
            : text('look_owned_by_nobody'),
        ]),
      ]),
      ...(isMaster
        ? [
            element('h3', '', [text('look_grant_title')]),
            element(
              'div',
              'look-grants',
              Object.values(state.characters).map((character) => {
                const has = character.owned?.includes(look.id) ?? false;
                const toggle = textButton('choice', `${has ? '✓' : '🔒'} ${character.name}`, () =>
                  store.dispatch({
                    type: 'grantLook',
                    character: character.id,
                    look: look.id,
                    owned: !has,
                  }),
                );
                toggle.setAttribute('aria-pressed', String(has));
                return toggle;
              }),
            ),
            element('p', 'field__hint', [text('look_grant_hint')]),
          ]
        : []),
    ],
  };
}
