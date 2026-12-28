import { describe, expect, it } from 'vitest';
import { glossaryTerms, termMatches } from '../../src/ui/glossary.ts';

const ids = (words: string) => termMatches(words).map((match) => match.term.id);

describe('explained terms (Screens 1.5)', () => {
  it('finds the terms of a skill line, each once', () => {
    expect(ids('Embestir 8 · Al voltant, radi 2 · Afecta: Enemics · Recàrrega: 2 rondes')).toEqual([
      'effect_charge',
      'area_around',
      'affects',
      'cooldown',
    ]);
    expect(ids('Dany +1 · Mal · Un objectiu · Afecta: Tothom · Cada torn')).toEqual([
      'stat_damage',
      'effect_damage',
      'area_single',
      'affects',
      'cooldown',
    ]);
  });

  it('prefers the longest term and never matches inside a word', () => {
    expect(ids('Reducció de dany 1 · Precisió +1 · CA 12')).toEqual([
      'stat_damageReduction',
      'stat_armourClassReduction',
      'stat_armourClass',
    ]);
    expect(ids('Malalt · Curador · Atacar')).toEqual([]);
    expect(termMatches('Atac 3 · Abast 1')).toMatchObject([
      { start: 0, end: 4 },
      { start: 9, end: 14 },
    ]);
  });

  it('explains every term, with labels no two terms share', () => {
    const terms = glossaryTerms();
    expect(terms.every((term) => term.about.trim().length > 0 && term.labels.length > 0)).toBe(
      true,
    );
    const labels = terms.flatMap((term) => term.labels);
    const shared = labels.filter((label, index) => labels.indexOf(label) !== index);
    expect(shared).toEqual([]);
  });
});
