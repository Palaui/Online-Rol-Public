import { describe, expect, it } from 'vitest';
import { settled } from './lab.ts';

const runs = (count: number, score: (index: number) => number) =>
  Array.from({ length: count }, (_, index) => score(index));

describe('the weapon lab stopping early', () => {
  const reference = runs(20, (index) => (index % 2 === 0 ? 0.6 : 0));

  it('never stops before ten runs', () => {
    expect(
      settled(
        runs(5, () => 1),
        reference,
      ),
    ).toBe(false);
  });

  it('stops a weapon clearly better than the reference', () => {
    expect(
      settled(
        runs(10, () => 0.9),
        reference,
      ),
    ).toBe(true);
  });

  it('stops a weapon clearly worse than the reference', () => {
    expect(
      settled(
        runs(10, () => 0),
        reference,
      ),
    ).toBe(true);
  });

  it('stops a weapon that plays just like the reference', () => {
    const alike = runs(20, () => 0.7);
    expect(
      settled(
        runs(10, () => 0.72),
        alike,
      ),
    ).toBe(true);
  });

  it('keeps playing a weapon whose odds are still unclear', () => {
    expect(
      settled(
        runs(10, (index) => (index % 3 === 0 ? 0.6 : 0)),
        reference,
      ),
    ).toBe(false);
  });

  it('keeps playing ten failures against a reference that seldom wins either', () => {
    const seldom = runs(20, (index) => (index % 5 === 0 ? 0.6 : 0));
    expect(
      settled(
        runs(10, () => 0),
        seldom,
      ),
    ).toBe(false);
  });

  it('only checks every five runs', () => {
    expect(
      settled(
        runs(11, () => 0.9),
        reference,
      ),
    ).toBe(false);
  });
});
