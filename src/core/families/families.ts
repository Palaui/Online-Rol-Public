import { LONGEST_DESCRIPTION, LONGEST_NAME, nextId } from '../gems/editing.ts';
import type { GameState } from '../state/gameState.ts';
import { type Behaviour, isBehaviour } from './behaviourKinds.ts';
import { type CreatureKind, isCreatureKind } from './creatureKinds.ts';

export const FAMILY_COLOURS = 9;
const FAMILY_KINDS = ['gem', 'monster'] as const;
export type FamilyKind = (typeof FAMILY_KINDS)[number];

export interface Family {
  readonly id: string;
  readonly name: string;
  readonly colour: number;
  readonly description: string;
  readonly behaviours?: readonly Behaviour[];
  readonly creature?: CreatureKind;
}

export type FamilyDraft = Omit<Family, 'id'>;

type FamilyProblem =
  | 'name_missing'
  | 'name_too_long'
  | 'description_too_long'
  | 'value_out_of_range';

export type FamilyAction =
  | {
      readonly type: 'saveFamily';
      readonly kind: FamilyKind;
      readonly family: FamilyDraft;
      readonly id?: string;
    }
  | { readonly type: 'deleteFamily'; readonly kind: FamilyKind; readonly id: string };

export function familiesOf(state: GameState, kind: FamilyKind): Readonly<Record<string, Family>> {
  return kind === 'gem' ? state.gemFamilies : state.monsterFamilies;
}

export function familyProblems(draft: FamilyDraft): FamilyProblem[] {
  const name = draft.name.trim();
  const colourFits =
    Number.isInteger(draft.colour) && draft.colour >= 0 && draft.colour < FAMILY_COLOURS;
  return [
    ...(name.length === 0 ? ['name_missing' as const] : []),
    ...(name.length > LONGEST_NAME ? ['name_too_long' as const] : []),
    ...(draft.description.length > LONGEST_DESCRIPTION ? ['description_too_long' as const] : []),
    ...(colourFits &&
    (draft.behaviours ?? []).every(isBehaviour) &&
    (draft.creature === undefined || isCreatureKind(draft.creature))
      ? []
      : ['value_out_of_range' as const]),
  ];
}

function withFamilies(
  state: GameState,
  kind: FamilyKind,
  families: Readonly<Record<string, Family>>,
): GameState {
  return kind === 'gem'
    ? { ...state, gemFamilies: families }
    : { ...state, monsterFamilies: families };
}

function save(state: GameState, kind: FamilyKind, draft: FamilyDraft, id?: string): GameState {
  const families = familiesOf(state, kind);
  if (familyProblems(draft).length > 0 || (id !== undefined && !(id in families))) {
    return state;
  }
  const familyId = id ?? nextId(families, `family_${kind}`);
  const family = { ...draft, id: familyId, name: draft.name.trim() };
  return withFamilies(state, kind, { ...families, [familyId]: family });
}

function leave<T extends { readonly family: string | null }>(
  items: Readonly<Record<string, T>>,
  id: string,
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(items).map(([key, item]) => [
      key,
      item.family === id ? { ...item, family: null } : item,
    ]),
  );
}

function remove(state: GameState, kind: FamilyKind, id: string): GameState {
  const { [id]: removed, ...families } = familiesOf(state, kind);
  if (!removed) {
    return state;
  }
  const emptied =
    kind === 'gem'
      ? { ...state, gems: leave(state.gems, id) }
      : { ...state, monsters: leave(state.monsters, id) };
  return withFamilies(emptied, kind, families);
}

export function reduceFamilies(state: GameState, action: FamilyAction): GameState {
  return action.type === 'saveFamily'
    ? save(state, action.kind, action.family, action.id)
    : remove(state, action.kind, action.id);
}
