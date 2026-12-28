import type { GameState } from '../state/gameState.ts';
import { isPersonal } from './personal.ts';

const BY_ID = [
  'gems',
  'gemFamilies',
  'monsterFamilies',
  'weapons',
  'characters',
  'monsters',
  'maps',
  'places',
  'paths',
  'looks',
] as const;

export interface Change {
  readonly field: string;
  readonly id?: string;
  readonly value?: unknown;
  readonly gone?: true;
}

type Loose = Readonly<Record<string, unknown>>;

const isById = (field: string) => (BY_ID as readonly string[]).includes(field);

export function changesBetween(before: GameState, after: GameState): Change[] {
  const old = before as unknown as Loose;
  const now = after as unknown as Loose;
  const changes: Change[] = [];
  for (const field of Object.keys(now)) {
    if (isPersonal(field) || old[field] === now[field]) {
      continue;
    }
    if (!isById(field)) {
      changes.push({ field, value: now[field] });
      continue;
    }
    const was = (old[field] ?? {}) as Loose;
    const is = now[field] as Loose;
    for (const id of Object.keys(is)) {
      if (was[id] !== is[id]) {
        changes.push({ field, id, value: is[id] });
      }
    }
    for (const id of Object.keys(was)) {
      if (!(id in is)) {
        changes.push({ field, id, gone: true });
      }
    }
  }
  return changes;
}

export function withChanges(state: GameState, changes: readonly Change[]): GameState {
  const next: Record<string, unknown> = { ...(state as unknown as Loose) };
  for (const change of changes) {
    if (isPersonal(change.field)) {
      continue;
    }
    if (change.id === undefined) {
      next[change.field] = change.value;
      continue;
    }
    const record = (next[change.field] ?? {}) as Loose;
    const { [change.id]: _, ...rest } = record;
    next[change.field] = change.gone ? rest : { ...record, [change.id]: change.value };
  }
  return next as unknown as GameState;
}
