import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { isLogin } from '../src/core/character/player.ts';
import {
  type CampaignInfo,
  campaignName,
  MAIN_CAMPAIGN,
  MAIN_CAMPAIGN_NAME,
} from '../src/core/online/lobby.ts';
import type { ProblemReport } from '../src/core/online/protocol.ts';
import type { SimulationResult } from '../src/core/online/simulation.ts';
import type { GameState } from '../src/core/state/gameState.ts';
import { type CampaignFile, createCampaignFile } from './campaignFile.ts';

const INDEX_FILE = 'campaigns.json';
const CAMPAIGNS = 'campaigns';
const ARCHIVED = 'archived';
const REPORTS = 'reports';
const SIMULATIONS = 'simulations.jsonl';
const CAMPAIGN_ID = /^campaign_[0-9]+$/;

export interface CampaignShelf {
  list(): readonly CampaignInfo[];
  players(): Readonly<Record<string, string>>;
  masters(): Readonly<Record<string, string>>;
  keepMasterAt(login: string, campaign: string): void;
  load(campaign: string): GameState;
  save(campaign: string, state: GameState): void;
  add(info: CampaignInfo, state: GameState): void;
  rename(campaign: string, name: string): void;
  assign(login: string, campaign: string | null): void;
  remove(campaign: string): void;
  keepCopy(campaign: string, name: string): void;
  copies(campaign: string): readonly string[];
  readCopy(campaign: string, name: string): GameState | null;
  keepReport(report: Omit<ProblemReport, 'name'>): void;
  reports(since?: string): readonly ProblemReport[];
  keepSimulation(result: SimulationResult): void;
  simulations(since?: string): readonly SimulationResult[];
  flush(): void;
}

interface Index {
  readonly campaigns: readonly CampaignInfo[];
  readonly players: Readonly<Record<string, string>>;
  readonly masters: Readonly<Record<string, string>>;
}

function loginsTo(saved: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries((saved ?? {}) as Record<string, unknown>).filter(
      (entry): entry is [string, string] => isLogin(entry[0]) && isCampaignId(entry[1]),
    ),
  );
}

const isCampaignId = (id: unknown): id is string =>
  typeof id === 'string' && (id === MAIN_CAMPAIGN || CAMPAIGN_ID.test(id));

function foldersOf(directory: string): CampaignInfo[] {
  const folder = join(directory, CAMPAIGNS);
  return existsSync(folder)
    ? readdirSync(folder)
        .filter((id) => CAMPAIGN_ID.test(id))
        .map((id) => ({ id, name: id }))
    : [];
}

function readIndex(directory: string, path: string, warn: (message: string) => void): Index {
  if (!existsSync(path)) {
    return { campaigns: [], players: {}, masters: {} };
  }
  try {
    const saved = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
    const campaigns = (Array.isArray(saved.campaigns) ? saved.campaigns : []).flatMap((each) => {
      const { id, name } = (each ?? {}) as Record<string, unknown>;
      return isCampaignId(id) && typeof name === 'string'
        ? [{ id, name: campaignName(name) ?? id }]
        : [];
    });
    return { campaigns, players: loginsTo(saved.players), masters: loginsTo(saved.masters) };
  } catch (error) {
    const kept = join(directory, 'backups', `unreadable-campaigns-${stamp()}.json`);
    mkdirSync(join(directory, 'backups'), { recursive: true });
    renameSync(path, kept);
    warn(
      `${path} could not be read (${String(error)}); kept as ${kept}, campaigns found again from their folders.`,
    );
    return { campaigns: foldersOf(directory), players: {}, masters: {} };
  }
}

function stamp(): string {
  return new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
}

export function createCampaignShelf(
  directory: string,
  seed: () => GameState,
  warn: (message: string) => void = () => {},
): CampaignShelf {
  const indexPath = join(directory, INDEX_FILE);
  const saved = readIndex(directory, indexPath, warn);
  let campaigns: readonly CampaignInfo[] = saved.campaigns.some((each) => each.id === MAIN_CAMPAIGN)
    ? saved.campaigns
    : [{ id: MAIN_CAMPAIGN, name: MAIN_CAMPAIGN_NAME }, ...saved.campaigns];
  const known = (logins: Readonly<Record<string, string>>) =>
    Object.fromEntries(
      Object.entries(logins).filter(([, campaign]) =>
        campaigns.some((each) => each.id === campaign),
      ),
    );
  let players: Readonly<Record<string, string>> = known(saved.players);
  let masters: Readonly<Record<string, string>> = known(saved.masters);
  const files = new Map<string, CampaignFile>();
  const folderOf = (campaign: string) =>
    campaign === MAIN_CAMPAIGN ? directory : join(directory, CAMPAIGNS, campaign);
  const fileOf = (campaign: string, start: () => GameState = seed) => {
    let file = files.get(campaign);
    if (!file) {
      file = createCampaignFile(folderOf(campaign), start, Date.now, warn);
      files.set(campaign, file);
    }
    return file;
  };
  const writeIndex = () => {
    try {
      mkdirSync(directory, { recursive: true });
      const next = `${indexPath}.next`;
      writeFileSync(next, JSON.stringify({ campaigns, players, masters }, null, 2));
      renameSync(next, indexPath);
    } catch (error) {
      warn(`Could not save ${indexPath}: ${String(error)}`);
    }
  };
  return {
    list: () => campaigns,
    players: () => players,
    masters: () => masters,
    keepMasterAt(login, campaign) {
      if (masters[login] !== campaign) {
        masters = { ...masters, [login]: campaign };
        writeIndex();
      }
    },
    load: (campaign) => fileOf(campaign).load(),
    save: (campaign, state) => fileOf(campaign).save(state),
    add(info, state) {
      campaigns = [...campaigns, info];
      fileOf(info.id, () => state).load();
      writeIndex();
    },
    rename(campaign, name) {
      campaigns = campaigns.map((each) => (each.id === campaign ? { ...each, name } : each));
      writeIndex();
    },
    assign(login, campaign) {
      const { [login]: _, ...others } = players;
      players = campaign === null ? others : { ...others, [login]: campaign };
      writeIndex();
    },
    remove(campaign) {
      if (campaign === MAIN_CAMPAIGN) {
        return;
      }
      files.get(campaign)?.flush();
      files.delete(campaign);
      campaigns = campaigns.filter((each) => each.id !== campaign);
      players = Object.fromEntries(Object.entries(players).filter(([, at]) => at !== campaign));
      masters = Object.fromEntries(Object.entries(masters).filter(([, at]) => at !== campaign));
      writeIndex();
      const folder = folderOf(campaign);
      if (existsSync(folder)) {
        try {
          const archive = join(directory, ARCHIVED);
          mkdirSync(archive, { recursive: true });
          renameSync(folder, join(archive, `${campaign}-${stamp()}`));
        } catch (error) {
          warn(`Could not archive ${folder}: ${String(error)}`);
        }
      }
    },
    keepCopy(campaign, name) {
      try {
        fileOf(campaign).keepCopy(name);
      } catch (error) {
        warn(`Could not keep a copy of ${campaign}: ${String(error)}`);
      }
    },
    copies: (campaign) => fileOf(campaign).copies(),
    readCopy: (campaign, name) => fileOf(campaign).readCopy(name),
    keepReport(report) {
      const folder = join(directory, REPORTS);
      try {
        mkdirSync(folder, { recursive: true });
        const base = `report-${report.at.replace(/[-:.TZ]/g, '').slice(0, 14)}-${report.login}`;
        const taken = new Set(readdirSync(folder));
        let name = base;
        for (let count = 2; taken.has(`${name}.json`); count += 1) {
          name = `${base}-${count}`;
        }
        writeFileSync(join(folder, `${name}.json`), JSON.stringify({ name, ...report }));
      } catch (error) {
        warn(`Could not keep a report from ${report.login}: ${String(error)}`);
      }
    },
    reports(since) {
      const folder = join(directory, REPORTS);
      if (!existsSync(folder)) {
        return [];
      }
      return readdirSync(folder)
        .filter((file) => file.endsWith('.json'))
        .sort()
        .flatMap((file) => {
          try {
            const report = JSON.parse(readFileSync(join(folder, file), 'utf8')) as ProblemReport;
            return since === undefined || report.at > since ? [report] : [];
          } catch {
            return [];
          }
        });
    },
    keepSimulation(result) {
      try {
        appendFileSync(join(directory, SIMULATIONS), `${JSON.stringify(result)}\n`);
      } catch (error) {
        warn(`Could not keep a simulation from ${result.login}: ${String(error)}`);
      }
    },
    simulations(since) {
      const file = join(directory, SIMULATIONS);
      if (!existsSync(file)) {
        return [];
      }
      return readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line) => {
          try {
            const result = JSON.parse(line) as SimulationResult;
            return since === undefined || result.at > since ? [result] : [];
          } catch {
            return [];
          }
        });
    },
    flush() {
      for (const file of files.values()) {
        file.flush();
      }
    },
  };
}
