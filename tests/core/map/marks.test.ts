import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { terrainAt } from '../../../src/core/map/battleMap.ts';
import { mapFromText, mapToText } from '../../../src/core/map/mapText.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });

describe('marks (Mechanics 6.6)', () => {
  it('are placed on a wall or floor and written by the master', () => {
    const placed = reduce(master(), {
      type: 'placeSecret',
      map: 'map_tavern_cellar',
      tile: { x: 0, y: 0 },
      kind: 'mark',
      difficulty: 5,
      damage: 0,
      size: 0,
    });
    const mark = placed.maps.map_tavern_cellar?.secrets.find(
      (each) => each.kind === 'mark' && !each.style,
    );
    expect(mark).toBeDefined();
    const written = reduce(placed, {
      type: 'writeMark',
      map: 'map_tavern_cellar',
      mark: mark?.id ?? '',
      text: 'Aquí dormia el frare.',
    });
    const map = written.maps.map_tavern_cellar;
    expect(map?.secrets.find((each) => each.kind === 'mark' && !each.style)?.text).toBe(
      'Aquí dormia el frare.',
    );
    const player = reduce(
      { ...placed, profile: 'player' },
      {
        type: 'writeMark',
        map: 'map_tavern_cellar',
        mark: mark?.id ?? '',
        text: 'no',
      },
    );
    expect(
      player.maps.map_tavern_cellar?.secrets.find((each) => each.kind === 'mark' && !each.style)
        ?.text,
    ).toBe(undefined);
    const copied = map && mapFromText(map.id, JSON.parse(mapToText(map)));
    expect(copied && !('problem' in copied) ? copied.secrets.at(-1)?.text : null).toBe(
      'Aquí dormia el frare.',
    );
  });

  it('tell the story of the dungeons, one of them pointing to the hidden one', () => {
    const state = sampleCampaign();
    const marks = ['map_bat_cave', 'map_old_mine'].flatMap(
      (id) => state.maps[id]?.secrets.filter((each) => each.kind === 'mark') ?? [],
    );
    expect(marks.length).toBeGreaterThanOrEqual(7);
    for (const id of ['map_bat_cave', 'map_old_mine']) {
      const map = state.maps[id];
      for (const mark of map?.secrets.filter((each) => each.kind === 'mark') ?? []) {
        expect(map && terrainAt(map, mark.tile)).not.toBeNull();
      }
    }
    expect(marks.some((mark) => mark.text?.includes('Font Negra'))).toBe(true);
  });
});
