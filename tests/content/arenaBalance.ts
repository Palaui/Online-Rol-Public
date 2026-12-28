import { expect } from 'vitest';
import { referenceParty } from '../../src/content/referenceParty.ts';
import type { Tier } from './balanceJobs.ts';
import type { BalanceSuite } from './balanceSuite.ts';

const RUNS = 100;
const ARENA = 'map_riudarenes_arena';
const PURPLE_NOISE = 0.03;
const LEVELS = 10;

const TIERS: readonly (readonly [string, Tier])[] = [
  ['start', 'start'],
  ['seasoned', 'seasoned'],
  ['veteran', 'veteran'],
  ['valley', 'blue'],
  ['purple', 'purple'],
];

function challengeMonsters(level: number) {
  const keeper = referenceParty().maps[ARENA]?.people.find((person) => person.challenges);
  const challenge = keeper?.challenges?.[level - 1];
  if (!challenge) {
    throw new Error(`no challenge ${level}`);
  }
  return challenge.monsters;
}

const CELLS = Array.from({ length: LEVELS }, (_, index) => index + 1).flatMap((level) =>
  TIERS.map(([name, tier]) => ({ level, name, tier })),
);

export const ARENA_SUITE: BalanceSuite = {
  title: 'the arena for a party of three (Content 5)',
  jobs: CELLS.map(({ level, tier }) => ({
    kind: 'match',
    party: { tier },
    map: ARENA,
    monsters: challengeMonsters(level),
    runs: RUNS,
    seed: 11,
  })),
  checks: [
    {
      name: 'climbs from easy to as hard as the Vena Blava at 5 and out of the valley’s reach at 7',
      run: (results) => {
        const rates = Array.from({ length: LEVELS }, (_, index) =>
          Object.fromEntries(
            CELLS.flatMap((cell, at) =>
              cell.level === index + 1 ? [[cell.name, Number(results[at] ?? 0)] as const] : [],
            ),
          ),
        );
        for (const [index, each] of rates.entries()) {
          console.log(
            `arena ${index + 1}: ${Object.entries(each)
              .map(([tier, rate]) => `${tier} ${Math.round(rate * 100)}%`)
              .join(', ')}`,
          );
        }
        const at = (level: number) => rates[level - 1] ?? {};
        expect(at(1).start).toBeGreaterThanOrEqual(0.85);
        expect(at(5).start).toBeLessThanOrEqual(0.15);
        expect(at(5).veteran).toBeLessThanOrEqual(0.3);
        expect(at(5).valley).toBeGreaterThanOrEqual(0.5);
        expect(at(7).valley).toBeLessThanOrEqual(0.1);
        const purple = [7, 8, 9, 10].map((level) => at(level).purple ?? 0);
        for (const [index, rate] of purple.slice(1).entries()) {
          expect(rate, `arena ${index + 8} after ${index + 7}`).toBeLessThanOrEqual(
            (purple[index] ?? 0) + PURPLE_NOISE,
          );
        }
        expect(purple[0]).toBeGreaterThanOrEqual(0.5);
        expect(purple[3]).toBeGreaterThanOrEqual(0.05);
      },
    },
  ],
};
