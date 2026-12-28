import { healthOf } from '../character/health.ts';
import type { GameState } from '../state/gameState.ts';

type RestReportKind = 'short' | 'long' | 'sleep' | 'home' | 'wait';

interface RestedCharacter {
  readonly id: string;
  readonly healed: number;
  readonly uses: number;
}

export interface RestReport {
  readonly kind: RestReportKind;
  readonly from: number;
  readonly to: number;
  readonly characters: readonly RestedCharacter[];
  readonly dungeon?: boolean;
  readonly kit?: string;
  readonly price?: number;
  readonly payer?: string;
}

function usesSpent(state: GameState, id: string): number {
  return Object.values(state.spentUses[id] ?? {}).reduce((sum, spent) => sum + spent, 0);
}

function campKits(state: GameState, id: string): number {
  return (state.characters[id]?.bank ?? []).filter((piece) => {
    const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
    const cast = gem?.type === 'consumable' && gem.casts ? state.gems[gem.casts] : undefined;
    return cast?.skill.effect === 'camp';
  }).length;
}

function restReport(
  before: GameState,
  after: GameState,
  kind: RestReportKind,
  paid?: { readonly price: number; readonly payer: string },
): RestReport {
  const characters = Object.values(after.characters)
    .filter((each) => !each.creating && !each.waiting)
    .map((each) => {
      const was = before.characters[each.id];
      const healed = was
        ? Math.max(0, healthOf(after, each).current - healthOf(before, was).current)
        : 0;
      return {
        id: each.id,
        healed,
        uses: Math.max(0, usesSpent(before, each.id) - usesSpent(after, each.id)),
      };
    });
  const kit = Object.keys(after.characters).find(
    (id) => campKits(after, id) < campKits(before, id),
  );
  return {
    kind,
    from: before.journey.time,
    to: after.journey.time,
    characters,
    ...((after.fight?.restRooms?.length ?? 0) > (before.fight?.restRooms?.length ?? 0)
      ? { dungeon: true }
      : {}),
    ...(kit ? { kit } : {}),
    ...(paid ? paid : {}),
  };
}

export function withRestReport(
  before: GameState,
  after: GameState,
  kind: RestReportKind,
  paid?: { readonly price: number; readonly payer: string },
): GameState {
  return after === before ? after : { ...after, restReport: restReport(before, after, kind, paid) };
}

export function restReportKey(report: RestReport): string {
  return `${report.kind}|${report.from}|${report.to}`;
}
