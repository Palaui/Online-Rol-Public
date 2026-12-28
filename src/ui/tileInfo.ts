import { text } from '../content/text/texts.ts';
import { FOE_LOOK, lookOf, portraitOf } from '../core/character/look.ts';
import { bossRulesOf, deviceUsed, isFlying, isShielded, isVulnerable } from '../core/fight/boss.ts';
import {
  type Fight,
  type Fighter,
  fighterAt,
  fighterHealth,
  isHidden,
  isResting,
} from '../core/fight/fight.ts';
import { fleeTurnsLeft, foeMood, MOOD_ICONS } from '../core/fight/foeMood.ts';
import { partySees, partySight } from '../core/fight/partySight.ts';
import { fighterStates, STATE_ICONS } from '../core/fight/states.ts';
import type { BattleMap, Secret, Tile } from '../core/map/battleMap.ts';
import { deviceShows } from '../core/map/devices.ts';
import { isExplored, isFoggy } from '../core/map/fog.ts';
import { personPortrait, vendorPortrait } from '../core/map/personFace.ts';
import { EVERYONE, foundBy, isSprung, PARTY, secretAt } from '../core/map/secrets.ts';
import { sayingOf } from '../core/quests/quests.ts';
import { isRevealed } from '../core/reveal/reveal.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { lockingQuest } from '../core/world/exitLocks.ts';
import { wasBeaten } from '../core/world/progress.ts';
import { anchorPathsNear, VEIN_HOME, veinAnchors } from '../core/world/vein.ts';
import { chestState } from './chestPanel.ts';
import { element } from './dom.ts';
import { faceSvg } from './faceBadge.ts';
import { tokenSvg } from './lookPanel.ts';
import { openSheet } from './sheetMenu.ts';

interface Info {
  readonly title: string;
  readonly badge: string;
  readonly lines: readonly string[];
}

function viewerOf(state: GameState): string {
  if (state.profile === 'master') {
    return EVERYONE;
  }
  return state.playMode === 'videogame' ? PARTY : state.selected;
}

export function secretName(secret: Secret): string {
  if (secret.kind === 'mark' && secret.style) {
    return text(`lore_${secret.style}`);
  }
  return secret.kind === 'trap'
    ? text(`trap_${secret.trap ?? 'spikes'}`)
    : text(`secret_${secret.kind}`);
}

function knowsFoe(state: GameState, template: string): boolean {
  return (
    state.profile === 'master' ||
    isRevealed(state, 'monster', template) ||
    wasBeaten(state, template)
  );
}

function moodLine(state: GameState, fighter: Fighter): string[] {
  const mood = state.fight ? foeMood(state, state.fight, fighter) : null;
  return mood
    ? [
        `${MOOD_ICONS[mood]} ${text(`mood_${mood}`)}: ${text(`mood_about_${mood}`, {
          turns: fleeTurnsLeft(fighter),
        })}`,
      ]
    : [];
}

function stateLines(state: GameState, fighter: Fighter): string[] {
  return state.fight
    ? [
        ...moodLine(state, fighter),
        ...fighterStates(state.fight, fighter).map(
          (each) => `${STATE_ICONS[each]} ${text(`state_${each}`)}: ${text(`state_about_${each}`)}`,
        ),
      ]
    : [];
}

function fighterInfo(state: GameState, fighter: Fighter): Info | null {
  const health = fighterHealth(state, fighter);
  const healthLine = text('info_health', { current: health.current, most: health.most });
  if (fighter.source.kind === 'character') {
    const character = state.characters[fighter.source.id];
    return {
      title: fighter.name,
      badge: tokenSvg(lookOf(character), fighter.name),
      lines: [healthLine, ...stateLines(state, fighter)],
    };
  }
  const monster = state.monsters[fighter.source.template];
  if (!monster) {
    return null;
  }
  const badge = tokenSvg(
    monster.look ?? FOE_LOOK,
    fighter.name,
    portraitOf(monster.look ?? FOE_LOOK, monster.id, true),
  );
  if (!knowsFoe(state, monster.id)) {
    return {
      title: text('info_unknown'),
      badge,
      lines: [...moodLine(state, fighter), text('info_unknown_hint')],
    };
  }
  const family = monster.family ? state.monsterFamilies[monster.family] : undefined;
  const skills = monster.skills.flatMap((piece) => {
    const gem = piece && state.gems[piece.gem];
    return gem ? [gem.name] : [];
  });
  return {
    title: fighter.name,
    badge,
    lines: [
      [
        text('monster_label', { value: monster.rarity }),
        ...(family ? [text('monster_family', { name: family.name })] : []),
      ].join(' · '),
      healthLine,
      ...stateLines(state, fighter),
      ...(isResting(fighter) ? [text('info_resting')] : []),
      ...(state.fight && isShielded(state, state.fight, fighter) ? [text('info_shielded')] : []),
      ...(state.fight && isFlying(state, state.fight, fighter) ? [text('info_flying')] : []),
      ...(state.fight && isVulnerable(state.fight, fighter) ? [text('info_vulnerable')] : []),
      ...(bossRulesOf(state, fighter)?.exposed ? [text('info_exposed')] : []),
      ...(skills.length > 0 ? [text('info_skills', { names: skills.join(', ') })] : []),
      ...(family?.description ? [family.description] : []),
    ],
  };
}

function placeInfo(state: GameState, map: BattleMap, tile: Tile): Info | null {
  const at = (each: { readonly tile: Tile }) => each.tile.x === tile.x && each.tile.y === tile.y;
  const device = (map.devices ?? []).find(at);
  if (device) {
    const used = state.fight?.map === map.id && deviceUsed(state.fight, device.id);
    return {
      title: text(`device_${device.kind}`),
      badge: '',
      lines: [text(`device_${device.kind}_${deviceShows(device, used)}`), text('device_hint')],
    };
  }
  const vendor = map.vendors.find(at);
  if (vendor) {
    return {
      title: vendor.name,
      badge: faceSvg(vendor.name, vendorPortrait(vendor)),
      lines: [text('info_vendor'), ...(vendor.says ? [`«${vendor.says}»`] : [])],
    };
  }
  const person = map.people.find(at);
  if (person?.trade === 'board') {
    return {
      title: person.name,
      badge: '',
      lines: [
        text('info_board'),
        ...(state.profile === 'master' && person.note ? [person.note] : []),
      ],
    };
  }
  if (person) {
    return {
      title: person.name,
      badge: faceSvg(person.name, personPortrait(person)),
      lines: [
        text(person.healPrice > 0 || person.unfixes ? 'info_helper' : 'info_person'),
        ...(person.says && (state.profile === 'master' || state.playMode === 'videogame')
          ? [`«${sayingOf(state, map.id, person)}»`]
          : []),
        ...(state.profile === 'master' && person.note ? [person.note] : []),
      ],
    };
  }
  const secret = secretAt(map, tile);
  if (secret && foundBy(map, secret.id, viewerOf(state))) {
    return {
      title: secretName(secret),
      badge: '',
      lines: [
        secret.kind === 'chest'
          ? chestState(map, secret)
          : (secret.kind === 'mark' || secret.kind === 'book') && secret.text
            ? secret.text
            : secret.kind === 'trap'
              ? isSprung(map, secret.id)
                ? text('trap_spent')
                : `${text(`info_trap_${secret.trap ?? 'spikes'}`)} ${text(`info_disarm_${secret.disarm ?? 'near'}`)}`
              : text(`info_secret_${secret.kind}`),
        ...(secret.kind === 'book' && secret.teaches
          ? [
              text('book_lesson', {
                name: state.monsterFamilies[secret.teaches.family]?.name ?? '',
              }),
            ]
          : []),
      ],
    };
  }
  const exit = map.exits.find(at);
  if (exit?.vein) {
    const anchors = veinAnchors(state);
    return {
      title: text('info_vein'),
      badge: '',
      lines: [
        map.id !== VEIN_HOME
          ? text(
              anchorPathsNear(state, map.id).every((id) => state.paths[id]?.discovered)
                ? 'info_vein_found'
                : 'info_vein_home',
            )
          : anchors.length === 0
            ? text('info_vein_nowhere')
            : text('info_vein_to', { names: anchors.map((each) => each.name).join(', ') }),
      ],
    };
  }
  if (exit && exit.to === null) {
    return { title: text('info_exit_out_title'), badge: '', lines: [text('info_exit_out')] };
  }
  const there = exit?.to ? state.maps[exit.to] : undefined;
  if (there) {
    return {
      title: text('info_exit'),
      badge: '',
      lines: [
        text('info_exit_to', { name: there.name }),
        ...(exit && lockingQuest(state, exit)
          ? [text('info_exit_locked', { name: lockingQuest(state, exit)?.name ?? '' })]
          : []),
      ],
    };
  }
  return null;
}

export function tileInfo(state: GameState, fight: Fight, tile: Tile): Info | null {
  const map = state.maps[fight.map];
  const master = state.profile === 'master';
  const fighter = fighterAt(state, fight, tile);
  if (fighter && (master || (!isHidden(fighter) && partySees(state, fight, fighter)))) {
    return fighterInfo(state, fighter);
  }
  const known =
    master ||
    (map !== undefined && !isFoggy(map)) ||
    (map !== undefined &&
      (isExplored(map, tile) || partySight(state, fight).has(tile.y * map.width + tile.x)));
  return map && known ? placeInfo(state, map, tile) : null;
}

export function openTileInfo(root: HTMLElement, store: Store, tile: Tile): boolean {
  const state = store.getState();
  const fight = state.fight;
  const info = fight && tileInfo(state, fight, tile);
  if (!info) {
    return false;
  }
  const badge = element('div', 'tile-info__badge');
  badge.innerHTML = info.badge;
  openSheet(root, info.title, [
    ...(info.badge ? [badge] : []),
    element(
      'ul',
      'book__facts',
      info.lines.map((line) => element('li', '', [line])),
    ),
  ]);
  return true;
}
