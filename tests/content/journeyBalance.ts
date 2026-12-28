import { expect } from 'vitest';
import type { JourneyStage } from './balanceJobs.ts';
import type { BalanceSuite } from './balanceSuite.ts';
import { JOURNEY } from './journey.ts';

const JOURNEYS = 6;
const DECENT_STYLE = 'decents';
const VEIN = 'Vena Blava';
const RUNS = 20;
const RARITY_LETTERS = 'WGBPO';

function counts(rarities: readonly number[]): string {
  return rarities
    .map((count, rarity) => (count > 0 ? `${count}${RARITY_LETTERS[rarity]}` : ''))
    .filter(Boolean)
    .join(' ');
}

export const JOURNEY_SUITE: BalanceSuite = {
  title: 'the valley played through with what it gives (Content 3.2)',
  jobs: Array.from({ length: JOURNEYS }, (_, index) => ({
    kind: 'journey',
    style: DECENT_STYLE,
    runs: RUNS,
    seed: index + 1,
  })),
  checks: [
    {
      name: 'reaches every stage able to clear it, and the Vena Blava about half the times (answer 377 A)',
      run: (results) => {
        const journeys = results as readonly (readonly JourneyStage[])[];
        journeys.forEach((reports, index) => {
          for (const report of reports) {
            console.log(
              `journey ${index + 1} · ${report.stage}: clears ${Math.round(report.odds.clearRate * 100)}% · passives ${counts(report.passives)} · weapons ${counts(report.weaponRarities)} · money ${report.money} · arena ${report.arena}`,
            );
          }
        });
        const mean = (stage: string) => {
          const rates = journeys.flatMap((reports) =>
            reports.filter((each) => each.stage === stage).map((each) => each.odds.clearRate),
          );
          return rates.reduce((sum, rate) => sum + rate, 0) / Math.max(1, rates.length);
        };
        for (const stage of JOURNEY.filter((each) => each.steps.length > 0)) {
          if (stage.name === VEIN) {
            expect(mean(stage.name), stage.name).toBeGreaterThanOrEqual(0.3);
            expect(mean(stage.name), stage.name).toBeLessThanOrEqual(0.65);
          } else {
            expect(mean(stage.name), stage.name).toBeGreaterThanOrEqual(0.6);
          }
        }
      },
    },
  ],
};
