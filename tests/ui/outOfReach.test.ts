import { describe, expect, it } from 'vitest';
import { tellsOutOfReach } from '../../src/ui/fightActions.ts';

const SHOT = { kind: 'weapon' as const, weapon: 0, skill: null };

describe('a tap on a foe out of reach (answer 871 A)', () => {
  it('says so in a fight whenever an attack is ready', () => {
    expect(tellsOutOfReach(false, null, true, true)).toBe(true);
    expect(tellsOutOfReach(false, SHOT, true, true)).toBe(true);
  });

  it('says so while exploring only once a skill is chosen', () => {
    expect(tellsOutOfReach(true, null, true, true)).toBe(false);
    expect(tellsOutOfReach(true, SHOT, true, true)).toBe(true);
  });

  it('never for a mate, nor without an attack ready', () => {
    expect(tellsOutOfReach(false, SHOT, true, false)).toBe(false);
    expect(tellsOutOfReach(false, SHOT, false, true)).toBe(false);
  });
});
