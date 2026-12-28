import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { LORE_STYLES } from '../../src/core/map/battleMap.ts';
import { mapToText, readMapText } from '../../src/core/map/mapText.ts';
import { LONGEST_MARK_TEXT } from '../../src/core/map/secrets.ts';

const state = sampleCampaign();

describe('the lore of the valley (Content 2.0)', () => {
  it('leaves at least one plaque, stone or sign with the world’s past on every place’s map', () => {
    for (const place of Object.values(state.places)) {
      const map = place.maps[0] ? state.maps[place.maps[0]] : undefined;
      if (!map || map.id === 'map_vein_home') {
        continue;
      }
      const lore = map.secrets.filter((secret) => secret.kind === 'mark' && secret.style);
      expect(lore.length, map.id).toBeGreaterThan(0);
      for (const mark of lore) {
        expect(mark.text?.length ?? 0, map.id).toBeGreaterThan(20);
        expect(mark.text?.length ?? 0, map.id).toBeLessThanOrEqual(LONGEST_MARK_TEXT);
        expect(map.tiles[mark.tile.y * map.width + mark.tile.x], map.id).toBe(
          mark.style === 'decor' ? '#' : '.',
        );
      }
    }
    const styles = new Set(
      Object.values(state.maps).flatMap((map) => map.secrets.flatMap((each) => each.style ?? [])),
    );
    expect([...styles].sort()).toEqual([...LORE_STYLES].sort());
  });

  it('keeps the look of a plaque in the map text', () => {
    const market = state.maps.map_riudarenes_market;
    const read = market && readMapText(mapToText(market));
    expect(typeof read === 'object' && read?.secrets?.some((each) => each.style === 'statue')).toBe(
      true,
    );
  });
});
