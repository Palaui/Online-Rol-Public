import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { FIGHT_SCENARIOS, scenarioName, scenarioSetup } from '../../src/content/fightScenarios.ts';
import {
  GEAR_LEVELS,
  purpleParty,
  REFERENCE_TIERS,
  referenceParty,
} from '../../src/content/referenceParty.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { partyHealth } from '../../src/core/character/health.ts';
import type { DungeonStep } from '../../src/core/fight/dungeonRun.ts';
import { runDungeon } from '../../src/core/fight/dungeonRun.ts';
import { forgedWeapon } from '../../src/core/gems/merging.ts';
import { seededRandom } from '../../src/core/random.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { DUNGEON_RUNS, withDungeonRooms } from '../content/dungeonRuns.ts';
import { GUILD_BOSSES } from '../content/guildBosses.ts';
import { winRate } from '../content/winRate.ts';

const LAB_DUNGEONS: Readonly<Record<string, readonly DungeonStep[]>> = {
  ...DUNGEON_RUNS,
  veinHeart: (DUNGEON_RUNS.blueVein ?? []).slice(-1),
};

export const LAB_RUNS = Number(process.env.LAB_RUNS ?? 12);
const LAB_SEED = Number(process.env.LAB_SEED ?? 7);

const REPORTS = '.local/lab';
const PARTS = `${REPORTS}/parts`;

export const TIERS = REFERENCE_TIERS;

export function tierParty(tier: string): GameState {
  const start = withDungeonRooms(referenceParty());
  return (TIERS[tier] ?? TIERS.start)?.(start) ?? start;
}

interface DungeonResult {
  readonly cleared: number;
  readonly reached: readonly number[];
  readonly health: number;
  readonly runs: number;
  readonly scores: readonly number[];
}

const LEAST_RUNS = 10;
const CHECK_EVERY = 5;
const CLEAR_GAP = 2.5;
const ALIKE_GAP = 0.05;
const ALIKE_SPREAD = 0.04;

interface Spread {
  readonly mean: number;
  readonly error: number;
}

function spreadOf(scores: readonly number[]): Spread {
  const mean = scores.reduce((sum, each) => sum + each, 0) / Math.max(1, scores.length);
  const variance =
    scores.reduce((sum, each) => sum + (each - mean) ** 2, 0) / Math.max(1, scores.length - 1);
  return { mean, error: Math.sqrt(variance / Math.max(1, scores.length)) };
}

export function settled(scores: readonly number[], reference: readonly number[]): boolean {
  if (scores.length < LEAST_RUNS || scores.length % CHECK_EVERY !== 0) {
    return false;
  }
  const mine = spreadOf(scores);
  const theirs = spreadOf(reference);
  const pooled = spreadOf([
    ...scores.map((each) => each - mine.mean),
    ...reference.map((each) => each - theirs.mean),
  ]);
  const deviation = pooled.error * Math.sqrt(scores.length + reference.length);
  const apart = deviation * Math.sqrt(1 / scores.length + 1 / reference.length);
  const gap = Math.abs(mine.mean - theirs.mean);
  return gap > CLEAR_GAP * apart || (gap < ALIKE_GAP && mine.error < ALIKE_SPREAD);
}

function healthLeft(state: GameState, characters: readonly string[]): number {
  const total = partyHealth(state, characters);
  return total.most > 0 ? total.current / total.most : 0;
}

export function playDungeon(
  state: GameState,
  dungeon: string,
  most: number,
  reference?: readonly number[],
): DungeonResult {
  const steps = LAB_DUNGEONS[dungeon] ?? [];
  const characters = Object.keys(state.characters);
  const random = seededRandom(LAB_SEED);
  const played: ReturnType<typeof runDungeon>[] = [];
  const scores: number[] = [];
  while (played.length < most && !(reference && settled(scores, reference))) {
    const run = runDungeon(state, characters, steps, random);
    played.push(run);
    scores.push(run.cleared ? healthLeft(run.state, characters) : 0);
  }
  const runs = played.length;
  const cleared = played.filter((run) => run.cleared);
  return {
    cleared: cleared.length / runs,
    reached: steps.map((_, index) => played.filter((run) => run.rooms > index).length / runs),
    health:
      cleared.length > 0
        ? cleared.reduce((sum, run) => sum + healthLeft(run.state, characters), 0) / cleared.length
        : 0,
    runs,
    scores,
  };
}

type Carried = 'role' | 'second';

const HEALS: readonly string[] = ['heal', 'revive', 'restore', 'cleanse'];

export function carrierOf(state: GameState, weapon: string): string {
  const found = state.weapons[weapon];
  if (!found) {
    return 'character_berta';
  }
  if (found.ranged) {
    return 'character_lluc';
  }
  if (found.gems.some((gem) => HEALS.includes(state.gems[gem]?.skill.effect ?? ''))) {
    return 'character_greta';
  }
  return found.icon === 'maceShield' ? 'character_nil' : 'character_berta';
}

function armed(state: GameState, weapon: string | null, carried: Carried): GameState {
  const piece = weapon ? state.weapons[weapon] : undefined;
  if (!piece || !weapon) {
    return state;
  }
  const carrier = carrierOf(state, weapon);
  return {
    ...state,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => {
        if (carried === 'role' && id !== carrier) {
          return [id, character];
        }
        const slot = carried === 'role' ? 0 : 1;
        const weapons = character.weapons.map((held, index) =>
          index === slot ? forgedWeapon(piece) : held,
        );
        return [id, { ...character, weapons }];
      }),
    ),
  };
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

function writeReport(name: string, lines: readonly string[]): void {
  mkdirSync(REPORTS, { recursive: true });
  writeFileSync(`${REPORTS}/${name}.md`, `${lines.join('\n')}\n`);
}

export function dungeonLab(dungeon: string): void {
  const lines = [
    `# ${dungeon} (${LAB_RUNS} runs each)`,
    '',
    '| Party | Cleared | Health left | Reached room by room |',
    '|---|---|---|---|',
  ];
  for (const tier of Object.keys(TIERS)) {
    const result = playDungeon(tierParty(tier), dungeon, LAB_RUNS);
    lines.push(
      `| ${tier} | ${percent(result.cleared)} | ${percent(result.health)} | ${result.reached.map(percent).join(' → ')} |`,
    );
  }
  writeReport(`dungeon-${dungeon}`, lines);
}

export function weaponLab(
  tier: string,
  rarity: number,
  dungeon: string,
  carried: Carried,
  shard = 0,
  shards = 1,
): void {
  const party = tierParty(tier);
  const weapons = Object.values(party.weapons)
    .filter((weapon) => weapon.rarity === rarity)
    .map((weapon) => weapon.id)
    .sort()
    .filter((_, index) => index % shards === shard);
  const title = [
    `# Rarity ${rarity} weapons, ${tier} party, ${dungeon} (up to ${LAB_RUNS} runs; a weapon stops once it is clearly apart from the reference or clearly alike)`,
    '',
    carried === 'role'
      ? 'The one who would carry it takes it as their first weapon and keeps their second: Lluc a ranged weapon, Greta a healing staff, Nil a mace and shield, Berta any other melee weapon. The others keep theirs.'
      : 'Every character takes the weapon as their second one and keeps their first.',
    '',
    '| Weapon | Cleared | Health left | Runs |',
    '|---|---|---|---|',
  ];
  const line = (name: string, result: DungeonResult) =>
    `| ${name} | ${percent(result.cleared)} | ${percent(result.health)} | ${result.runs} |`;
  const reference = playDungeon(party, dungeon, LAB_RUNS);
  const rows = [
    ...(shard === 0 ? [line('(reference)', reference)] : []),
    ...weapons.map((weapon) =>
      line(weapon, playDungeon(armed(party, weapon, carried), dungeon, LAB_RUNS, reference.scores)),
    ),
  ];
  mkdirSync(PARTS, { recursive: true });
  writeFileSync(
    `${PARTS}/weapons-${tier}-${dungeon}-${carried}.${shard}.json`,
    JSON.stringify({ title, rows }),
  );
}

export function joinParts(): void {
  if (!existsSync(PARTS)) {
    return;
  }
  const reports = new Map<string, { title: string[]; rows: string[] }>();
  for (const file of readdirSync(PARTS).sort()) {
    const name = file.replace(/\.\d+\.json$/, '');
    const part = JSON.parse(readFileSync(`${PARTS}/${file}`, 'utf8')) as {
      title: string[];
      rows: string[];
    };
    const report = reports.get(name) ?? { title: part.title, rows: [] };
    report.rows.push(...part.rows);
    reports.set(name, report);
  }
  for (const [name, report] of reports) {
    const [first, ...rest] = report.rows;
    writeReport(name, [...report.title, ...(first ? [first] : []), ...rest.sort()]);
  }
  rmSync(PARTS, { recursive: true });
}

const ARENA = 'map_riudarenes_arena';

export function arenaLab(): void {
  const tiers: Record<string, GameState> = {
    ...Object.fromEntries(Object.keys(TIERS).map((tier) => [tier, tierParty(tier)])),
    purple: purpleParty(referenceParty()),
  };
  const challenges =
    tierParty('start').maps[ARENA]?.people.find((person) => person.challenges)?.challenges ?? [];
  const lines = [
    `# Arena (${LAB_RUNS} runs each)`,
    '',
    `| Challenge | ${Object.keys(tiers).join(' | ')} |`,
    `|---|${Object.keys(tiers)
      .map(() => '---')
      .join('|')}|`,
  ];
  challenges.forEach((challenge, index) => {
    const rates = Object.values(tiers).map((state) =>
      percent(
        winRate(
          state,
          { map: ARENA, monsters: challenge.monsters },
          LAB_RUNS,
          seededRandom(LAB_SEED),
        ),
      ),
    );
    lines.push(`| ${index + 1} | ${rates.join(' | ')} |`);
  });
  writeReport('arena', lines);
}

export function guildLab(): void {
  const lines = [
    `# Guild bosses (${LAB_RUNS} runs each; target 50–85% for their rank's party)`,
    '',
    '| Boss | Party | Wins |',
    '|---|---|---|',
  ];
  for (const { map, tier, partyAt } of GUILD_BOSSES) {
    const state = tierParty(tier);
    const rate = winRate(
      state,
      { map, ...(partyAt ? { partyAt } : {}) },
      LAB_RUNS,
      seededRandom(LAB_SEED),
    );
    lines.push(`| ${map} | ${tier} | ${percent(rate)} |`);
  }
  writeReport('guilds', lines);
}

export function scenariosLab(): void {
  const world = sampleCampaign();
  const lines = [
    `# Fight scenarios (${LAB_RUNS} runs each; * marks the expected gear)`,
    '',
    `| Fight | ${GEAR_LEVELS.join(' | ')} |`,
    `|---|${GEAR_LEVELS.map(() => '---').join('|')}|`,
  ];
  const only = process.env.LAB_ONLY?.split(',') ?? [];
  const chosen = FIGHT_SCENARIOS.filter(
    (scenario) => only.length === 0 || only.some((part) => scenario.id.includes(part)),
  );
  for (const scenario of chosen) {
    const rates = GEAR_LEVELS.map((gear) => {
      const setup = scenarioSetup(world, scenario, gear);
      const rate = setup
        ? winRate(
            setup.state,
            {
              map: setup.map,
              monsters: setup.monsters,
              ...(setup.partyAt ? { partyAt: setup.partyAt } : {}),
            },
            LAB_RUNS,
            seededRandom(LAB_SEED),
          )
        : 0;
      return `${percent(rate)}${gear === scenario.gear ? '*' : ''}`;
    });
    lines.push(`| ${scenarioName(world, scenario)} | ${rates.join(' | ')} |`);
  }
  writeReport('scenarios', lines);
}
