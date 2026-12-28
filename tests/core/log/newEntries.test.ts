import { describe, expect, it } from 'vitest';
import { LONGEST_LOG, type LogEntry, newEntries } from '../../../src/core/log/gameLog.ts';

const entry = (time: number, who = 'Anna'): LogEntry => ({
  time,
  kind: 'travel',
  params: { who },
});

const copied = (log: readonly LogEntry[]) => JSON.parse(JSON.stringify(log)) as LogEntry[];

describe('which log lines are new (Screens 4.3)', () => {
  it('finds only the added lines when the server sends the whole log again', () => {
    const before = [entry(1), entry(2), entry(3), entry(4), entry(5)];
    const after = [...copied(before), entry(6)];
    expect(newEntries(before, after)).toEqual([entry(6)]);
  });

  it('finds nothing new when the same log comes back as new objects', () => {
    const before = [entry(1), entry(2), entry(3)];
    expect(newEntries(before, copied(before))).toEqual([]);
  });

  it('keeps finding the added lines once the oldest are dropped', () => {
    const before = Array.from({ length: LONGEST_LOG }, (_, at) => entry(at));
    const after = [...copied(before).slice(2), entry(LONGEST_LOG), entry(LONGEST_LOG + 1)];
    expect(newEntries(before, after)).toEqual([entry(LONGEST_LOG), entry(LONGEST_LOG + 1)]);
  });

  it('tells a repeated line apart from the old one', () => {
    const before = [entry(1), entry(2, 'Bru')];
    const after = [...copied(before), entry(2, 'Bru')];
    expect(newEntries(before, after)).toEqual([entry(2, 'Bru')]);
  });

  it('shows nothing when a whole other campaign arrives', () => {
    expect(newEntries([entry(1)], [entry(7, 'Bru'), entry(8, 'Bru')])).toEqual([]);
    expect(newEntries([], [entry(7), entry(8)])).toEqual([]);
  });
});
