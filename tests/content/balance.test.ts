import { beforeAll, describe, it } from 'vitest';
import { ARENA_SUITE } from './arenaBalance.ts';
import type { BalanceResult } from './balanceJobs.ts';
import { inWorkers } from './balancePool.ts';
import type { BalanceSuite } from './balanceSuite.ts';
import { DUNGEON_SUITE } from './dungeonBalance.ts';
import { FAMILY_SUITE } from './familyBalance.ts';
import { GUILD_SUITE } from './guildBalance.ts';
import { JOURNEY_SUITE } from './journeyBalance.ts';
import { PLAY_STYLES_SUITE } from './playStylesBalance.ts';

const LONG_RUN_MILLISECONDS = 60 * 60 * 1000;

const SUITES: readonly BalanceSuite[] = [
  JOURNEY_SUITE,
  PLAY_STYLES_SUITE,
  ARENA_SUITE,
  DUNGEON_SUITE,
  FAMILY_SUITE,
  GUILD_SUITE,
];

describe.skipIf(process.env.npm_lifecycle_event !== 'balance')('the balance lab', () => {
  const results = new Map<BalanceSuite, readonly BalanceResult[]>();
  beforeAll(async () => {
    const all = await inWorkers<BalanceResult>(SUITES.flatMap((suite) => suite.jobs));
    let from = 0;
    for (const suite of SUITES) {
      results.set(suite, all.slice(from, from + suite.jobs.length));
      from += suite.jobs.length;
    }
  }, LONG_RUN_MILLISECONDS);

  for (const suite of SUITES) {
    describe(suite.title, () => {
      for (const check of suite.checks) {
        it(check.name, () => check.run(results.get(suite) ?? []));
      }
    });
  }
});
