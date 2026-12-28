import { expect } from 'vitest';
import type { BalanceSuite } from './balanceSuite.ts';
import { GUILD_BOSSES as BOSSES } from './guildBosses.ts';

const RUNS = 60;

export const GUILD_SUITE: BalanceSuite = {
  title: 'the guild bosses (Concept: Guild Missions)',
  jobs: BOSSES.map(({ map, tier, partyAt }) => ({
    kind: 'match',
    party: { tier },
    map,
    ...(partyAt ? { partyAt } : {}),
    runs: RUNS,
    seed: 7,
  })),
  checks: [
    {
      name: 'are hard for the party their rank expects: F for a starting party, F+ for a seasoned one',
      run: (results) => {
        BOSSES.forEach(({ map, tier }, at) => {
          const rate = Number(results[at] ?? 0);
          console.log(`${map} (${tier}): ${Math.round(rate * 100)}%`);
          expect(rate, map).toBeGreaterThanOrEqual(0.5);
          expect(rate, map).toBeLessThanOrEqual(0.85);
        });
      },
    },
  ],
};
