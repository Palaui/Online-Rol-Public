import { describe, expect, it } from 'vitest';
import { simulationSummary } from '../../src/ui/simulator.ts';

describe('the result of a fight simulation (Season 25)', () => {
  it('says who won, in how many rounds, with which gear and at what cost', () => {
    const result = {
      at: '2026-11-08T20:00:00.000Z',
      login: 'master',
      scenario: 'fight_goat_meadow',
      name: 'Prat de les Cabres',
      choice: 'expected' as const,
      gear: 'start',
      won: true,
      rounds: 4,
      healthLost: 0.254,
      fallen: 1,
      partySize: 4,
    };
    expect(simulationSummary(result)).toBe(
      "Victòria en 4 rondes, amb equipament inicial. Vida perduda: 25%. Caiguts: 1 de 4. El resultat s'ha desat.",
    );
    expect(simulationSummary({ ...result, won: false, gear: 'worn' })).toContain(
      'Derrota a la ronda 4, amb equipament gastat',
    );
  });
});
