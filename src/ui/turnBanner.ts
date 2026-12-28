import { text } from '../content/text/texts.ts';
import { lookOf, portraitOf } from '../core/character/look.ts';
import { currentFighter, type Fight } from '../core/fight/fight.ts';
import type { Seat } from '../core/online/seats.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element } from './dom.ts';
import { faceSvg } from './faceBadge.ts';

const SHOWN_MILLISECONDS = 2600;
const FADE_MILLISECONDS = 400;

export interface TurnBanner {
  readonly key: string;
  readonly words: string;
  readonly yours: boolean;
  readonly foe: boolean;
  readonly face: string;
}

export function turnBanner(
  state: GameState,
  fight: Fight | null,
  seat: Seat | undefined,
): TurnBanner | null {
  const fighter = fight && !fight.exploring ? currentFighter(fight) : undefined;
  if (!fight || !fighter) {
    return null;
  }
  const announced = fight.announced?.fighter === fighter.id ? fight.announced : undefined;
  const key = `${fight.map}|${fight.round}|${fight.turn}|${fighter.id}|${announced?.skillName ?? ''}`;
  if (announced) {
    const { x, y } = announced.target;
    const target = fight.fighters.find((each) => each.tile.x === x && each.tile.y === y);
    const template =
      fighter.source.kind === 'monster' ? state.monsters[fighter.source.template] : undefined;
    const character =
      fighter.source.kind === 'character' ? state.characters[fighter.source.id] : undefined;
    return {
      key,
      words: target
        ? text('turn_banner_attack', {
            name: fighter.name,
            skill: announced.skillName,
            target: target.name,
          })
        : text('turn_banner_attack_tile', { name: fighter.name, skill: announced.skillName }),
      yours: false,
      foe: fighter.side === 'foes',
      face: template?.look
        ? faceSvg(fighter.name, portraitOf(template.look, template.id, true))
        : character
          ? faceSvg(character.name, portraitOf(lookOf(character), character.name, false))
          : '',
    };
  }
  if (fighter.source.kind !== 'character') {
    const template = state.monsters[fighter.source.template];
    const face = template?.look
      ? faceSvg(fighter.name, portraitOf(template.look, template.id, true))
      : '';
    return {
      key,
      words: text('turn_banner_foe', { name: fighter.name }),
      yours: false,
      foe: true,
      face,
    };
  }
  const character = state.characters[fighter.source.id];
  const player = character?.player;
  const yours = seat
    ? seat.role === 'player' && player === seat.login
    : state.profile === 'player' && state.selected === fighter.source.id;
  const face = character
    ? faceSvg(character.name, portraitOf(lookOf(character), character.name, false))
    : '';
  return {
    key,
    words: yours
      ? text('turn_banner_yours')
      : player
        ? text('turn_banner_player', { name: fighter.name, player })
        : text('turn_banner_foe', { name: fighter.name }),
    yours,
    foe: false,
    face,
  };
}

export function watchTurnBanner(root: HTMLElement, store: Store): void {
  let shown = '';
  let timer: number | undefined;
  const refresh = () => {
    const state = store.getState();
    const banner = turnBanner(state, state.fight, store.seat);
    if (!banner || banner.key === shown) {
      return;
    }
    shown = banner.key;
    root.querySelector('.turn-banner')?.remove();
    window.clearTimeout(timer);
    const face = element('span', 'mini-face turn-banner__face');
    face.innerHTML = banner.face;
    const card = element(
      'div',
      `turn-banner${banner.yours ? ' turn-banner--yours' : ''}${banner.foe ? ' turn-banner--foe' : ''}`,
      [...(banner.face ? [face] : []), element('strong', '', [banner.words])],
    );
    card.setAttribute('role', 'status');
    root.append(card);
    timer = window.setTimeout(() => {
      card.classList.add('turn-banner--fading');
      window.setTimeout(() => card.remove(), FADE_MILLISECONDS);
    }, SHOWN_MILLISECONDS);
  };
  store.subscribe(refresh);
  refresh();
}
