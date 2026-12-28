import { describe, expect, it } from 'vitest';
import type { Weaponry } from '../../src/core/fight/attackChoices.ts';
import { PLAIN_SKILL } from '../../src/core/gems/gems.ts';
import { attackHint } from '../../src/ui/fightHud.ts';

describe('the heal hint (four-player playtest)', () => {
  it('says the fallen only stand with a revive skill', () => {
    const heal = { skill: { ...PLAIN_SKILL, effect: 'heal' } } as unknown as Weaponry;
    expect(attackHint(heal)).toMatch(/reviure/);
  });
});
