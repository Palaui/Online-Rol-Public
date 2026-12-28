import { describe, expect, it } from 'vitest';
import { GEM_TYPES } from '../../src/core/gems/gems.ts';
import { gemIconSvg, weaponIconSvg } from '../../src/ui/gemIcon.ts';
import { RARITY_COLORS, rarityColor } from '../../src/ui/rarityColors.ts';

function outlineOf(svg: string): string {
  return svg.replace(/id="[^"]+"|url\(#[^)]+\)|stop-color="[^"]+"/g, '');
}

describe('gem icons (ArtAndAudio 1.2)', () => {
  it('gives every gem type its own shape, and weapons another', () => {
    const shapes = new Set([
      ...GEM_TYPES.map((type) => outlineOf(gemIconSvg(type, 0))),
      outlineOf(weaponIconSvg(0)),
    ]);
    expect(shapes.size).toBe(GEM_TYPES.length + 1);
  });

  it('paints the shape in the colour of its rarity, one per rarity', () => {
    expect(new Set(RARITY_COLORS).size).toBe(7);
    expect(gemIconSvg('core', 5)).toContain(rarityColor(5));
    expect(rarityColor(9)).toBe(rarityColor(6));
    expect(rarityColor(-1)).toBe(rarityColor(0));
  });

  it('keeps gradients apart and names the icon safely', () => {
    const first = gemIconSvg('money', 1).match(/id="([^"]+)"/)?.[1];
    const second = gemIconSvg('money', 1).match(/id="([^"]+)"/)?.[1];
    expect(first).not.toBe(second);
    expect(gemIconSvg('core', 0, 'Cor "valent" <3')).toContain(
      'aria-label="Cor &#34;valent&#34; &#60;3"',
    );
  });
});
