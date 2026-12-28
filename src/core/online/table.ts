import { isCreating, isWaiting } from '../character/creation.ts';
import type { Action } from '../state/actions.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { reduce } from '../state/reduce.ts';
import { actionShapeFits } from './actionShape.ts';
import { type Change, changesBetween } from './changes.ts';
import { type Personal, personalOf, seated, seatView, withPersonal } from './personal.ts';
import { ownCharacter, type Seat } from './seats.ts';
import { withServerDice } from './serverDice.ts';

export interface Table {
  readonly shared: GameState;
  readonly personal: Readonly<Record<string, Personal>>;
}

export type Refusal = 'not_allowed' | 'no_character' | 'no_change';

export type Outcome =
  | { readonly kind: 'refused'; readonly reason: Refusal }
  | {
      readonly kind: 'changed';
      readonly table: Table;
      readonly changes: readonly Change[];
      readonly hand: Piece | null;
    };

const NEVER_SENT: readonly Action['type'][] = ['setProfile', 'startNewGame'];
const MASTER_ONLY: readonly Action['type'][] = [
  'admitCharacter',
  'admitEveryone',
  'setPlayMode',
  'askRoll',
  'closeRoll',
  'sendNote',
  'deleteNote',
  'showVoice',
  'sayNow',
  'waylay',
  'meetOnRoad',
  'quietRoads',
  'shutVein',
];
const WHILE_CREATING: readonly Action['type'][] = ['chooseStart', 'finishCreation', 'setLook'];
const WHILE_WAITING: readonly Action['type'][] = ['setLook'];

function personalAt(table: Table, seat: Seat): Personal {
  const kept = table.personal[seat.login] ?? {
    ...personalOf(table.shared),
    selected: ownCharacter(table.shared, seat) ?? table.shared.selected,
    hand: null,
  };
  return seated(table.shared, seat, kept);
}

export function viewOf(table: Table, seat: Seat): GameState {
  return seatView(table.shared, seat, personalAt(table, seat));
}

function charactersIn(action: Action): unknown[] {
  return [
    ...('character' in action ? [action.character] : []),
    ...(action.type === 'selectCharacter' ? [action.id] : []),
    ...(action.type === 'touchSlot' || action.type === 'dismantle' || action.type === 'tierUp'
      ? [action.slot?.character]
      : []),
    ...(action.type === 'moveSlot' ? [action.from?.character, action.to?.character] : []),
  ];
}

function refusalOf(table: Table, seat: Seat, action: Action): Refusal | null {
  if (NEVER_SENT.includes(action.type) || !actionShapeFits(action)) {
    return 'not_allowed';
  }
  if (seat.role === 'master') {
    return null;
  }
  if (MASTER_ONLY.includes(action.type)) {
    return 'not_allowed';
  }
  const own = ownCharacter(table.shared, seat);
  if (own === null) {
    return 'no_character';
  }
  const anyone = table.shared.playMode === 'videogame';
  if (
    charactersIn(action).some(
      (id) => typeof id !== 'string' || (anyone ? !(id in table.shared.characters) : id !== own),
    )
  ) {
    return 'not_allowed';
  }
  const character = table.shared.characters[own];
  if (isCreating(character)) {
    return WHILE_CREATING.includes(action.type) ? null : 'not_allowed';
  }
  return isWaiting(character) && !WHILE_WAITING.includes(action.type) ? 'not_allowed' : null;
}

export function playAt(
  table: Table,
  seat: Seat,
  sent: Action,
  warn: (message: string) => void = () => {},
  random?: () => number,
): Outcome {
  let next: GameState;
  let whole: GameState;
  try {
    const refusal = refusalOf(table, seat, sent);
    if (refusal) {
      return { kind: 'refused', reason: refusal };
    }
    whole = withPersonal(table.shared, personalAt(table, seat));
    next = reduce(whole, random ? withServerDice(sent, random) : sent);
  } catch (error) {
    warn(`Refused ${sent.type} from ${seat.login}: ${String(error)}`);
    return { kind: 'refused', reason: 'not_allowed' };
  }
  if (typeof next !== 'object' || next === null || next === whole) {
    return { kind: 'refused', reason: 'no_change' };
  }
  const personal = personalOf(next);
  const shared = {
    ...withPersonal(next, personalOf(table.shared)),
    playMode: seat.role === 'master' ? next.playMode : table.shared.playMode,
  };
  return {
    kind: 'changed',
    table: { shared, personal: { ...table.personal, [seat.login]: personal } },
    changes: changesBetween(table.shared, shared),
    hand: personal.hand,
  };
}

export function returnHand(table: Table, seat: Seat): Outcome | null {
  const view = viewOf(table, seat);
  const character = view.hand && view.characters[view.selected];
  const index = character ? character.bank.indexOf(null) : -1;
  if (!character || index < 0) {
    return null;
  }
  const outcome = playAt(table, seat, {
    type: 'touchSlot',
    slot: { character: character.id, area: 'bank', index },
  });
  return outcome.kind === 'changed' ? outcome : null;
}
