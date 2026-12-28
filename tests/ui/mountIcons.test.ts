import { describe, expect, it } from 'vitest';
import { MOUNT_SVG, mountIconHtml } from '../../src/content/mountEmoji.ts';

describe('mount icons (Marc: «necessitem un carro de fusta de l’època»)', () => {
  it('draws the carts as wooden carts, never the shopping trolley', () => {
    for (const icon of ['cart', 'wagon'] as const) {
      expect(MOUNT_SVG[icon]).toMatch(/^<svg/);
      expect(mountIconHtml(icon)).not.toContain('🛒');
    }
    expect(mountIconHtml('horse')).toContain('🏇');
  });
});
