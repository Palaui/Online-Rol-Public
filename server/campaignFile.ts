import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { type LogEntry, newEntries } from '../src/core/log/gameLog.ts';
import { restoreState, serializeState } from '../src/core/save/save.ts';
import type { GameState } from '../src/core/state/gameState.ts';

const CAMPAIGN_FILE = 'campaign.json';
const BACKUPS = 'backups';
const JOURNAL_FILE = 'journal.jsonl';
const SAVE_DELAY_MILLISECONDS = 1000;
const BACKUP_EVERY_MILLISECONDS = 15 * 60 * 1000;
const WHOLE_DAYS_KEPT = 2;
const DAILY_DAYS_KEPT = 30;
const BACKUP_NAME = /^campaign-\d{12}$/;
const COPY_NAME = /^[a-z]+(-[a-z]+)*-\d{12}$/;
const RETRY_MILLISECONDS = 5000;

export interface CampaignFile {
  load(): GameState;
  save(state: GameState): void;
  flush(): void;
  keepCopy(name: string): void;
  copies(): readonly string[];
  readCopy(name: string): GameState | null;
}

export function keptBackups(names: readonly string[]): readonly string[] {
  const backups = names.filter((name) => BACKUP_NAME.test(name)).sort();
  const days = [...new Set(backups.map((name) => name.slice(9, 17)))].sort().reverse();
  const whole = new Set(days.slice(0, WHOLE_DAYS_KEPT));
  const daily = new Set(days.slice(WHOLE_DAYS_KEPT, WHOLE_DAYS_KEPT + DAILY_DAYS_KEPT));
  return backups.filter((name, index) => {
    const day = name.slice(9, 17);
    return whole.has(day) || (daily.has(day) && backups[index + 1]?.slice(9, 17) !== day);
  });
}

export function journalLines(
  before: readonly LogEntry[],
  after: readonly LogEntry[],
): readonly LogEntry[] {
  const found = newEntries(before, after);
  if (found.length > 0 || after.length === 0) {
    return found;
  }
  const changed = JSON.stringify(after.at(-1)) !== JSON.stringify(before.at(-1));
  return changed ? after : [];
}

function stamp(at: number): string {
  return new Date(at).toISOString().slice(0, 16).replace(/[-:T]/g, '');
}

export function createCampaignFile(
  directory: string,
  seed: () => GameState,
  now: () => number = Date.now,
  warn: (message: string) => void = () => {},
): CampaignFile {
  const path = join(directory, CAMPAIGN_FILE);
  const backups = join(directory, BACKUPS);
  let pending: GameState | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastBackup = 0;
  let journaled: readonly LogEntry[] | null = null;

  const journal = (state: GameState) => {
    const lines = journaled === null ? [] : journalLines(journaled, state.log);
    journaled = state.log;
    if (lines.length === 0) {
      return;
    }
    try {
      mkdirSync(directory, { recursive: true });
      const at = new Date(now()).toISOString();
      appendFileSync(
        join(directory, JOURNAL_FILE),
        lines.map((entry) => `${JSON.stringify({ at, ...entry })}\n`).join(''),
      );
    } catch (error) {
      warn(`Could not write the journal of ${directory}: ${String(error)}`);
    }
  };

  const backUp = () => {
    if (!existsSync(path) || now() - lastBackup < BACKUP_EVERY_MILLISECONDS) {
      return;
    }
    mkdirSync(backups, { recursive: true });
    copyFileSync(path, join(backups, `campaign-${stamp(now())}.json`));
    lastBackup = now();
    const names = readdirSync(backups)
      .filter((file) => file.endsWith('.json'))
      .map((file) => file.slice(0, -'.json'.length));
    const kept = new Set(keptBackups(names));
    for (const old of names.filter((name) => BACKUP_NAME.test(name) && !kept.has(name))) {
      rmSync(join(backups, `${old}.json`));
    }
  };

  const write = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!pending) {
      return;
    }
    try {
      mkdirSync(directory, { recursive: true });
      backUp();
      const next = `${path}.next`;
      writeFileSync(next, serializeState(pending));
      renameSync(next, path);
      pending = null;
    } catch (error) {
      warn(`Could not save ${path}, trying again: ${String(error)}`);
      timer = setTimeout(write, RETRY_MILLISECONDS);
    }
  };

  return {
    load() {
      const saved = existsSync(path) ? restoreState(readFileSync(path, 'utf8')) : null;
      if (saved) {
        journaled = saved.log;
        return saved;
      }
      if (existsSync(path)) {
        mkdirSync(backups, { recursive: true });
        renameSync(path, join(backups, `unreadable-${stamp(now())}.json`));
      }
      const fresh = seed();
      journaled = fresh.log;
      pending = fresh;
      write();
      return fresh;
    },
    save(state) {
      journal(state);
      pending = state;
      timer ??= setTimeout(write, SAVE_DELAY_MILLISECONDS);
    },
    flush: write,
    keepCopy(name) {
      write();
      if (existsSync(path)) {
        mkdirSync(backups, { recursive: true });
        copyFileSync(path, join(backups, `${name}-${stamp(now())}.json`));
      }
    },
    copies() {
      return existsSync(backups)
        ? readdirSync(backups)
            .filter((file) => file.endsWith('.json'))
            .map((file) => file.slice(0, -'.json'.length))
            .filter((name) => COPY_NAME.test(name) && !name.startsWith('unreadable'))
            .sort((a, b) => b.slice(-12).localeCompare(a.slice(-12)))
        : [];
    },
    readCopy(name) {
      const file = join(backups, `${name}.json`);
      return COPY_NAME.test(name) && existsSync(file)
        ? restoreState(readFileSync(file, 'utf8'))
        : null;
    },
  };
}
