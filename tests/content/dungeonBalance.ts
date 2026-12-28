import { expect } from 'vitest';
import type { DungeonOdds } from '../../src/core/fight/dungeonRun.ts';
import type { BalanceResult, Tier } from './balanceJobs.ts';
import type { BalanceSuite } from './balanceSuite.ts';

const RUNS = 100;
const TIERS: readonly Tier[] = ['start', 'seasoned', 'veteran', 'blue'];
const DUNGEONS = ['blackSpring', 'batCave', 'oldMine', 'oldMineOrder', 'blueVein'] as const;
const CELLS = DUNGEONS.flatMap((dungeon) => TIERS.map((tier) => ({ dungeon, tier })));

function report(results: readonly BalanceResult[], dungeon: string): Record<string, number> {
  const tiers = TIERS.map((tier) => {
    const at = CELLS.findIndex((cell) => cell.dungeon === dungeon && cell.tier === tier);
    return [tier, (results[at] as DungeonOdds | undefined)?.clearRate ?? 0] as const;
  });
  console.log(
    `${dungeon}: ${tiers.map(([tier, rate]) => `${tier} ${Math.round(rate * 100)}%`).join(', ')}`,
  );
  return Object.fromEntries(tiers);
}

export const DUNGEON_SUITE: BalanceSuite = {
  title: 'whole dungeons for a party of four (answers 796–801)',
  jobs: CELLS.map(({ dungeon, tier }) => ({
    kind: 'dungeon',
    party: { tier, rooms: true },
    dungeon,
    runs: RUNS,
    seed: 7,
  })),
  checks: [
    {
      name: 'lets the starting party clear the Font Negra almost always (answer 798 A)',
      run: (results) => {
        expect(report(results, 'blackSpring').start).toBeGreaterThanOrEqual(0.8);
      },
    },
    {
      name: 'lets the starting party clear the Cova dels Ratpenats now and then, a seasoned one nearly always (answer 799 A)',
      run: (results) => {
        const cave = report(results, 'batCave');
        expect(cave.start).toBeGreaterThanOrEqual(0.3);
        expect(cave.start).toBeLessThanOrEqual(0.6);
        expect(cave.seasoned).toBeGreaterThanOrEqual(0.85);
      },
    },
    ...(
      [
        ['oldMine', 'the Engolidor'],
        ['oldMineOrder', 'the Order'],
      ] as const
    ).map(([dungeon, ending]) => ({
      name: `makes the Mina Vella ending at ${ending} about as hard as the other ending (answers 800 A and 819 A)`,
      run: (results: readonly BalanceResult[]) => {
        const mine = report(results, dungeon);
        expect(mine.start).toBeLessThanOrEqual(0.15);
        expect(mine.seasoned).toBeGreaterThanOrEqual(0.3);
        expect(mine.seasoned).toBeLessThanOrEqual(0.7);
        expect(mine.veteran).toBeGreaterThanOrEqual(0.6);
        expect(mine.veteran).toBeLessThanOrEqual(0.85);
      },
    })),
    {
      name: 'keeps the Vena Blava for a party with blues, who clear it most times (answer 801 A)',
      run: (results) => {
        const vein = report(results, 'blueVein');
        expect(vein.start).toBeLessThanOrEqual(0.15);
        expect(vein.seasoned).toBeLessThanOrEqual(0.25);
        expect(vein.blue).toBeGreaterThanOrEqual(0.6);
        expect(vein.blue).toBeLessThanOrEqual(0.85);
      },
    },
  ],
};
