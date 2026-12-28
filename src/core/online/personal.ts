import { forPlayer } from '../master/requests.ts';
import type { GameState } from '../state/gameState.ts';
import type { Change } from './changes.ts';
import { ownCharacter, type Seat } from './seats.ts';

const PERSONAL_FIELDS = [
  'hand',
  'profile',
  'selected',
  'viewingMonster',
  'viewingMap',
  'viewingWorld',
] as const;

type PersonalField = (typeof PERSONAL_FIELDS)[number];
export type Personal = Pick<GameState, PersonalField>;

export function isPersonal(field: string): field is PersonalField {
  return (PERSONAL_FIELDS as readonly string[]).includes(field);
}

export function personalOf(state: GameState): Personal {
  return {
    hand: state.hand,
    profile: state.profile,
    selected: state.selected,
    viewingMonster: state.viewingMonster,
    viewingMap: state.viewingMap,
    viewingWorld: state.viewingWorld,
  };
}

export function followingFight(before: GameState, after: GameState): GameState {
  const was = before.fight?.map;
  const now = after.fight?.map;
  return was !== undefined &&
    now !== undefined &&
    now !== was &&
    after.viewingMap === was &&
    now in after.maps
    ? { ...after, viewingMap: now }
    : after;
}

export function withPersonal(state: GameState, personal: Personal): GameState {
  return { ...state, ...personal };
}

export function seatView(state: GameState, seat: Seat, personal: Personal): GameState {
  const view = withPersonal(state, personal);
  return seat.role === 'master' ? view : forPlayer(view, ownCharacter(state, seat));
}

const SEAT_FIELDS = ['notes', 'log', 'rollRequests', 'voices', 'journey'];

export function changesFor(
  changes: readonly Change[],
  state: GameState,
  seat: Seat,
): readonly Change[] {
  if (seat.role === 'master' || !changes.some((each) => SEAT_FIELDS.includes(each.field))) {
    return changes;
  }
  const seen = forPlayer(state, ownCharacter(state, seat)) as unknown as Record<string, unknown>;
  return changes.map((each) =>
    SEAT_FIELDS.includes(each.field) ? { ...each, value: seen[each.field] } : each,
  );
}

export function seated(state: GameState, seat: Seat, personal: Personal): Personal {
  const own = ownCharacter(state, seat);
  const chosen = personal.selected in state.characters ? personal.selected : null;
  const selected =
    (state.playMode === 'videogame' ? chosen : null) ?? own ?? chosen ?? state.selected;
  return {
    ...personal,
    profile: seat.role,
    selected,
  };
}
