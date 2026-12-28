import { describe, expect, it } from 'vitest';
import { LOG_KINDS, type LogEntry } from '../../../src/core/log/gameLog.ts';
import { logFiltersFor, matchesLogFilter } from '../../../src/core/log/logFilters.ts';

const entry = (kind: LogEntry['kind'], secret = false): LogEntry => ({
  time: 0,
  kind,
  params: {},
  ...(secret ? { secret: true as const } : {}),
});

describe('log filters (answer 394 A)', () => {
  it('give every kind of line one topic, and *Tot* shows them all', () => {
    for (const kind of LOG_KINDS) {
      const topics = ['fight', 'loot', 'quests', 'world', 'rolls'] as const;
      expect(topics.filter((topic) => matchesLogFilter(entry(kind), topic))).toHaveLength(1);
      expect(matchesLogFilter(entry(kind), 'all')).toBe(true);
    }
    expect(matchesLogFilter(entry('attack'), 'fight')).toBe(true);
    expect(matchesLogFilter(entry('chest_opened'), 'loot')).toBe(true);
    expect(matchesLogFilter(entry('roll_answered'), 'rolls')).toBe(true);
  });

  it('offer *Secret* only to the master, with only the secret lines', () => {
    expect(logFiltersFor(false)).not.toContain('secret');
    expect(logFiltersFor(true)).toContain('secret');
    expect(matchesLogFilter(entry('roll_answered', true), 'secret')).toBe(true);
    expect(matchesLogFilter(entry('roll_answered'), 'secret')).toBe(false);
  });
});
