import { type TextKey, text } from '../content/text/texts.ts';
import type { MapStyle } from '../core/map/battleMap.ts';

const STYLE_KEYS: Readonly<Record<MapStyle, TextKey>> = {
  plains: 'style_plains',
  forest: 'style_forest',
  rocks: 'style_rocks',
  desert: 'style_desert',
  snow: 'style_snow',
  swamp: 'style_swamp',
  cave: 'style_cave',
  mine: 'style_mine',
  dungeon: 'style_dungeon',
  castle: 'style_castle',
  town: 'style_town',
};

export function styleName(style: MapStyle): string {
  return text(STYLE_KEYS[style]);
}
