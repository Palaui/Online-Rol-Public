import type { StockPiece } from '../shops/shops.ts';
import type { Action } from '../state/actions.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { fighterLines, fightLines, foundLines } from './fightLog.ts';
import { itemsLines } from './itemsLog.ts';
import type { Line } from './logLine.ts';
import { earnedLines, questLines, questsLines, reputationLines } from './questsLog.ts';
import { tableLines } from './tableLog.ts';
import { worldLines } from './worldLog.ts';

export const LOG_KINDS = [
  'travel',
  'rest_short',
  'rest_long',
  'explore_start',
  'fight_start',
  'combat_begins',
  'initiative',
  'attack',
  'attack_precise',
  'attack_hit',
  'attack_miss',
  'attack_precise_hit',
  'attack_precise_miss',
  'attack_unseen',
  'initiative_unseen',
  'hurt',
  'healed',
  'fell',
  'revealed',
  'boss_changed',
  'guild_rank_up',
  'warned_lane',
  'warned_ring',
  'warned_dive',
  'warned_toll',
  'warned_blast',
  'warned_cross',
  'warned_flood',
  'warned_says',
  'crashed',
  'grounded',
  'summoned',
  'vanished',
  'skill_used',
  'device_brazier',
  'device_candle',
  'device_bell',
  'device_crystal',
  'secret_found',
  'won',
  'encounter_won',
  'challenge_started',
  'challenge_won',
  'challenge_first',
  'challenge_lost',
  'lost',
  'fight_stopped',
  'explore_end',
  'loot',
  'spoils_taken',
  'spoils_used',
  'spoils_dropped',
  'bank_dropped',
  'bought',
  'rumour_place',
  'rumour_family',
  'sold',
  'healed_by',
  'unfixed',
  'look_earned',
  'quest_taken',
  'quest_done',
  'reward_taken',
  'quest_step',
  'quest_ready',
  'quest_ready_here',
  'character_ready',
  'character_admitted',
  'faction_met',
  'reputation',
  'decision_open',
  'decision_closed',
  'rolled',
  'talked',
  'chest_opened',
  'lever_pulled',
  'trap_disarmed',
  'book_read',
  'mark_read',
  'scene_started',
  'scene_voted',
  'scene_rolled',
  'scene_left',
  'roll_asked',
  'roll_answered',
  'note_sent',
  'said',
  'dismantled',
  'tiered_up',
  'stowed',
  'unstowed',
  'chest_stowed',
  'chest_unstowed',
  'waited',
  'slept',
  'slept_home',
  'waylaid',
  'night_rumour',
  'anchor_found',
  'vein_out',
  'leave_proposed',
  'left_map',
  'leave_stayed',
] as const;

export type LogKind = (typeof LOG_KINDS)[number];

export interface LogEntry {
  readonly time: number;
  readonly kind: LogKind;
  readonly params: Readonly<Record<string, string | number>>;
  readonly pieces?: readonly Piece[];
  readonly stock?: StockPiece;
  readonly secret?: true;
}

export interface LogEntry {
  readonly time: number;
  readonly kind: LogKind;
  readonly params: Readonly<Record<string, string | number>>;
  readonly pieces?: readonly Piece[];
  readonly stock?: StockPiece;
  readonly secret?: true;
}

export const LONGEST_LOG = 300;

function actionLines(before: GameState, after: GameState, action: Action): Line[] {
  return (
    fightLines(before, after, action) ??
    tableLines(before, after, action) ??
    worldLines(before, after, action) ??
    itemsLines(before, after, action) ??
    questsLines(before, after, action) ??
    []
  );
}

function changeLines(before: GameState, after: GameState, action: Action): Line[] {
  const fighting =
    before.fight && after.fight && before.fight !== after.fight
      ? fighterLines(before, after, before.fight, after.fight)
      : [];
  return [
    ...actionLines(before, after, action),
    ...fighting,
    ...foundLines(before, after),
    ...earnedLines(before, after, action),
    ...questLines(before, after),
    ...reputationLines(before, after),
  ];
}

export function withLog(state: GameState, lines: readonly Line[]): GameState {
  if (lines.length === 0) {
    return state;
  }
  const time = state.journey.time;
  const added = lines.map((each) => ({ ...each, time }));
  return { ...state, log: [...state.log, ...added].slice(-LONGEST_LOG) };
}

export function logged(before: GameState, after: GameState, action: Action): GameState {
  return after === before ? after : withLog(after, changeLines(before, after, action));
}

function entryKey(entry: LogEntry): string {
  return JSON.stringify(entry);
}

export function newEntries(before: readonly LogEntry[], after: readonly LogEntry[]): LogEntry[] {
  if (before.length === 0 || after === before) {
    return [];
  }
  const last = before.length - 1;
  const lastKey = entryKey(before[last] as LogEntry);
  for (let end = after.length - 1; end >= 0; end -= 1) {
    if (entryKey(after[end] as LogEntry) !== lastKey) {
      continue;
    }
    const overlap = Math.min(end, last);
    let same = true;
    for (let back = 1; back <= overlap && same; back += 1) {
      same = entryKey(after[end - back] as LogEntry) === entryKey(before[last - back] as LogEntry);
    }
    if (same) {
      return after.slice(end + 1);
    }
  }
  return [];
}
