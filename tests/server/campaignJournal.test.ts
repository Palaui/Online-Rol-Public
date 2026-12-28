import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createCampaignFile, journalLines } from '../../server/campaignFile.ts';
import type { LogEntry } from '../../src/core/log/gameLog.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { testCampaign } from '../core/state/testCampaign.ts';

const entry = (to: string, time = 1): LogEntry => ({ time, kind: 'travel', params: { to } });

describe('the campaign journal (Platforms 2.1)', () => {
  it('takes only the lines added since, or all of them when the log started again', () => {
    const first = [entry('a'), entry('b')];
    expect(journalLines(first, [...first, entry('c')])).toEqual([entry('c')]);
    expect(journalLines(first, first)).toEqual([]);
    expect(journalLines([], [entry('a')])).toEqual([entry('a')]);
    expect(journalLines(first, [entry('z')])).toEqual([entry('z')]);
  });

  it('keeps every log line with the real time it was saved, beyond the log the game keeps', () => {
    const folder = mkdtempSync(join(tmpdir(), 'journal-'));
    let clock = Date.parse('2026-10-30T20:00:00Z');
    const file = createCampaignFile(folder, testCampaign, () => clock);
    const start: GameState = file.load();
    file.save({ ...start, log: [entry('Estanyol')] });
    clock += 60_000;
    file.save({ ...start, log: [entry('Estanyol'), entry('Pont Vell', 2)] });
    file.flush();
    const lines = readFileSync(join(folder, 'journal.jsonl'), 'utf8')
      .trim()
      .split('\n')
      .map((each) => JSON.parse(each));
    expect(lines).toEqual([
      { at: '2026-10-30T20:00:00.000Z', ...entry('Estanyol') },
      { at: '2026-10-30T20:01:00.000Z', ...entry('Pont Vell', 2) },
    ]);
  });
});
