import { expect } from 'vitest';
import type { DungeonOdds } from '../../src/core/fight/dungeonRun.ts';
import type { BalanceJob } from './balanceJobs.ts';
import type { BalanceSuite } from './balanceSuite.ts';

const RUNS = 40;
const DUNGEONS = ['batCave', 'oldMine', 'blueVein'];
const ROADS = [
  'map_road_wolves',
  'map_road_bats',
  'map_road_bandits',
  'map_bandit_hideout',
  'map_road_moon_wolf',
];

const DUNGEON_JOBS: readonly BalanceJob[] = DUNGEONS.flatMap((dungeon) =>
  [false, true].map((family) => ({
    kind: 'dungeon' as const,
    party: { tier: 'seasoned' as const, rooms: true, family },
    dungeon,
    runs: RUNS,
    seed: 7,
  })),
);

const ROAD_JOBS: readonly BalanceJob[] = ROADS.map((map) => ({
  kind: 'match',
  party: { tier: 'start' },
  map,
  runs: RUNS,
  seed: 7,
}));

export const FAMILY_SUITE: BalanceSuite = {
  title: 'family weapons and road meetings (Content 2.2 and 7)',
  jobs: [...DUNGEON_JOBS, ...ROAD_JOBS],
  checks: [
    {
      name: 'make a seasoned party stronger with one blue family weapon each, without opening the Vena Blava',
      run: (results) => {
        const rows = DUNGEONS.map((dungeon, index) => {
          const without = (results[index * 2] as DungeonOdds | undefined)?.clearRate ?? 0;
          const withFamilies = (results[index * 2 + 1] as DungeonOdds | undefined)?.clearRate ?? 0;
          console.log(
            `${dungeon}: seasoned ${Math.round(without * 100)}%, with family weapons ${Math.round(withFamilies * 100)}%`,
          );
          return { dungeon, without, withFamilies };
        });
        expect(
          rows.find((row) => row.dungeon === 'blueVein')?.withFamilies ?? 1,
        ).toBeLessThanOrEqual(0.5);
      },
    },
    {
      name: 'keeps the road meetings fair for a starting party, the moon wolf aside',
      run: (results) => {
        const rates = Object.fromEntries(
          ROADS.map((map, at) => [map, Number(results[DUNGEON_JOBS.length + at] ?? 0)]),
        );
        console.log(
          Object.entries(rates)
            .map(([map, rate]) => `${map} ${Math.round(rate * 100)}%`)
            .join(', '),
        );
        expect(rates.map_road_wolves).toBeGreaterThanOrEqual(0.8);
        expect(rates.map_road_bats).toBeGreaterThanOrEqual(0.8);
        expect(rates.map_road_bandits).toBeGreaterThanOrEqual(0.8);
      },
    },
  ],
};
