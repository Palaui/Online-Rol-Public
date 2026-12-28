import type { LogEntry, LogKind } from './gameLog.ts';

export type Line = Omit<LogEntry, 'time'>;

export function line(kind: LogKind, params: Line['params'] = {}, extra: Partial<Line> = {}): Line {
  return { kind, params, ...extra };
}
