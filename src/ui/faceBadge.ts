import { DEFAULT_LOOK } from '../core/character/look.ts';
import type { Portrait } from '../core/character/portrait.ts';
import { personOn } from '../core/map/people.ts';
import { personPortrait } from '../core/map/personFace.ts';
import type { Quest } from '../core/quests/quests.ts';
import type { GameState } from '../core/state/gameState.ts';
import { element } from './dom.ts';
import { tokenSvg } from './lookPanel.ts';

export function faceSvg(name: string, portrait: Portrait): string {
  return tokenSvg(DEFAULT_LOOK, name, portrait);
}

export function miniFace(name: string, portrait: Portrait): HTMLElement {
  const face = element('span', 'mini-face');
  face.innerHTML = faceSvg(name, portrait);
  return face;
}

export function giverFace(state: GameState, quest: Quest): string {
  const giver = quest.giver && personOn(state, quest.giver.map, quest.giver.person);
  return giver && giver.trade !== 'board' ? faceSvg(giver.name, personPortrait(giver)) : '';
}
