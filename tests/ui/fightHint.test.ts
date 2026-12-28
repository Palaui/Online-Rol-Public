import { describe, expect, it } from 'vitest';
import { text } from '../../src/content/text/texts.ts';

describe('the fight hint (Concept Movement, answer 497 A)', () => {
  it('tells to walk with the joystick or keys, never by touching a tile', () => {
    const hint = text('fight_hint_context');
    expect(hint).toMatch(/joystick/);
    expect(hint).not.toMatch(/casella daurada/);
  });
});
