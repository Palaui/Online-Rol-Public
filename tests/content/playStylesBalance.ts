import { expect } from 'vitest';
import type { JourneyStage } from './balanceJobs.ts';
import type { BalanceSuite } from './balanceSuite.ts';
import { JOURNEY, PLAY_STYLES } from './journey.ts';

const JOURNEYS = 4;
const RUNS = 12;
const VEIN = 'Vena Blava';

interface StyleOdds {
  readonly stages: ReadonlyMap<string, number>;
  readonly chapter: number;
  readonly vein: number;
  readonly lessons: number;
}

function oddsOf(journeys: readonly (readonly JourneyStage[])[]): StyleOdds {
  const rates = new Map<string, number[]>();
  let lessons = 0;
  for (const reports of journeys) {
    for (const report of reports) {
      lessons = Math.max(lessons, report.lessons);
      if (JOURNEY.some((stage) => stage.name === report.stage && stage.steps.length > 0)) {
        rates.set(report.stage, [...(rates.get(report.stage) ?? []), report.odds.clearRate]);
      }
    }
  }
  const stages = new Map(
    [...rates].map(([stage, list]) => [stage, list.reduce((a, b) => a + b, 0) / list.length]),
  );
  const chapter = [...stages]
    .filter(([stage]) => stage !== VEIN)
    .reduce((product, [, rate]) => product * rate, 1);
  return { stages, chapter, vein: stages.get(VEIN) ?? 0, lessons };
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

const CELLS = PLAY_STYLES.flatMap((style) =>
  Array.from({ length: JOURNEYS }, (_, index) => ({ style, seed: index + 1 })),
);

export const PLAY_STYLES_SUITE: BalanceSuite = {
  title:
    'chapter 1 played by weak, advised, decent and expert players (answers 622 A, 636 A and 641 A)',
  jobs: CELLS.map(({ style, seed }) => ({
    kind: 'journey',
    style: style.name,
    runs: RUNS,
    seed,
  })),
  checks: [
    {
      name: 'gets through more often the better the players play',
      run: (results) => {
        const played = results as readonly (readonly JourneyStage[])[];
        const all = PLAY_STYLES.map((style) => ({
          style,
          odds: oddsOf(played.filter((_, at) => CELLS[at]?.style === style)),
        }));
        for (const { style, odds } of all) {
          const stages = [...odds.stages]
            .map(([stage, rate]) => `${stage} ${percent(rate)}`)
            .join(' · ');
          console.log(
            `${style.name}: capítol ${percent(odds.chapter)} · Vena Blava ${percent(odds.vein)} · consells ${odds.lessons} · ${stages}`,
          );
        }
        const [weak, advised, decent, expert] = all.map((each) => each.odds.chapter);
        expect(weak ?? 0).toBeLessThanOrEqual((advised ?? 0) + 0.05);
        expect(weak ?? 0).toBeLessThanOrEqual((decent ?? 0) + 0.05);
        expect(decent ?? 0).toBeLessThanOrEqual((expert ?? 0) + 0.05);
      },
    },
  ],
};
