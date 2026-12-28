import type { Tile } from '../../src/core/map/battleMap.ts';

export const GUILD_BOSSES: readonly {
  map: string;
  tier: 'start' | 'seasoned';
  partyAt?: Tile;
}[] = [
  { map: 'map_mill_fields', tier: 'start' },
  { map: 'map_bat_mother', tier: 'start' },
  { map: 'map_reed_twins', tier: 'start' },
  { map: 'map_hermitage_graveyard', tier: 'seasoned' },
  { map: 'map_odd_gorge', tier: 'seasoned' },
  { map: 'map_odd_bells', tier: 'seasoned', partyAt: { x: 21, y: 6 } },
];
