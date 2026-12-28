import { describe, expect, it } from 'vitest';
import { asksToTurnUpright } from '../../src/ui/uprightGate.ts';

describe('the phone held upright (Screens 7.2d)', () => {
  it('asks a phone held sideways to turn upright, on any screen', () => {
    expect(asksToTurnUpright({ touch: true, width: 844, height: 390, sideways: true })).toBe(true);
  });

  it('lets an upright phone play', () => {
    expect(asksToTurnUpright({ touch: true, width: 390, height: 844, sideways: false })).toBe(
      false,
    );
  });

  it('never asks tablets or computers to turn', () => {
    expect(asksToTurnUpright({ touch: true, width: 1180, height: 820, sideways: true })).toBe(
      false,
    );
    expect(asksToTurnUpright({ touch: false, width: 900, height: 500, sideways: true })).toBe(
      false,
    );
  });
});
