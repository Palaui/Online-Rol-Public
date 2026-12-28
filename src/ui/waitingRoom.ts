import { text } from '../content/text/texts.ts';
import { isCreating, isWaiting, waitingCharacters } from '../core/character/creation.ts';
import { ownCharacter, type Seat } from '../core/online/seats.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';

function statusLine(character: Character): string {
  if (isCreating(character)) {
    return text('waiting_creating', { name: character.name });
  }
  return text(isWaiting(character) ? 'waiting_ready' : 'waiting_inside', {
    name: character.name,
  });
}

function partyStatus(state: GameState): HTMLElement[] {
  const players = Object.values(state.characters)
    .filter((character) => character.player !== undefined)
    .sort((a, b) => a.name.localeCompare(b.name, 'ca'));
  return players.length === 0
    ? []
    : [
        element('h3', '', [text('waiting_party')]),
        element(
          'ul',
          'book__facts',
          players.map((character) => element('li', '', [statusLine(character)])),
        ),
      ];
}

function masterButtons(store: Store, state: GameState, character: Character): HTMLElement[] {
  const waiting = waitingCharacters(state);
  return [
    textButton('text-button text-button--primary', text('waiting_admit'), () =>
      store.dispatch({ type: 'admitCharacter', character: character.id }),
    ),
    ...(waiting.length > 1
      ? [
          textButton('text-button', text('waiting_admit_everyone', { count: waiting.length }), () =>
            store.dispatch({ type: 'admitEveryone' }),
          ),
        ]
      : []),
  ];
}

export function renderWaiting(store: Store, state: GameState, character: Character): HTMLElement[] {
  if (!isWaiting(character)) {
    return [];
  }
  if (state.profile === 'master') {
    return [
      element('section', 'section waiting-room', [
        element('h2', '', [text('waiting_master_title', { name: character.name })]),
        element('p', 'field__hint', [text('waiting_master_hint')]),
        element('div', 'look-grants', masterButtons(store, state, character)),
      ]),
    ];
  }
  return [
    element('section', 'section waiting-room', [
      element('h2', '', [text('waiting_title')]),
      element('p', '', [text('waiting_hint')]),
      ...partyStatus(state),
    ]),
  ];
}

export function hasOwnCharacter(seat: Seat, state: GameState): boolean {
  return seat.role === 'master' || ownCharacter(state, seat) !== null;
}

export function holdsSheet(seat: Seat | undefined, state: GameState, page: string): boolean {
  return (
    seat !== undefined &&
    page !== 'options' &&
    (!hasOwnCharacter(seat, state) || waitsToPlay(state))
  );
}

export function renderNoCharacter(): HTMLElement[] {
  return [
    element('section', 'section waiting-room', [
      element('h2', '', [text('no_character_title')]),
      element('p', '', [text('no_character_hint')]),
    ]),
  ];
}

export function waitsToPlay(state: GameState): boolean {
  return state.profile === 'player' && isWaiting(state.characters[state.selected]);
}
