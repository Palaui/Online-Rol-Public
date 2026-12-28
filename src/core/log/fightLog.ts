import { type Hit, precisionOf, resolveSkill } from '../fight/attack.ts';
import { type AttackChoice, type Weaponry, weaponryOf } from '../fight/attackChoices.ts';
import { attackTargets, isThrowing } from '../fight/attackReach.ts';
import {
  beingOfFighter,
  type Fight,
  type Fighter,
  fighterHealth,
  fightResult,
  isDown,
  isHidden,
} from '../fight/fight.ts';
import { partySees } from '../fight/partySight.ts';
import { warningAttack } from '../fight/warnings.ts';
import type { Tile } from '../map/battleMap.ts';
import { isSprung, secretAt } from '../map/secrets.ts';
import type { Action } from '../state/actions.ts';
import { characterName } from '../state/beings.ts';
import type { Character, GameState } from '../state/gameState.ts';
import type { LogKind } from './gameLog.ts';
import { type Line, line } from './logLine.ts';

function summonedLines(was: Fight, now: Fight): Line[] {
  const fresh = now.fighters.filter(
    (fighter) => fighter.summoner && !was.fighters.some((each) => each.id === fighter.id),
  );
  const bosses = [...new Set(fresh.map((fighter) => fighter.summoner))];
  return bosses.map((boss) =>
    line('summoned', {
      who: now.fighters.find((each) => each.id === boss)?.name ?? '',
      names: fresh
        .filter((fighter) => fighter.summoner === boss)
        .map((fighter) => fighter.name)
        .join(', '),
    }),
  );
}

function warningLines(after: GameState, was: Fight, now: Fight): Line[] {
  const before = was.warnings ?? [];
  const placed = (now.warnings ?? []).filter((warning) => !before.includes(warning));
  const lines = placed.flatMap((warning) => {
    const by = now.fighters.find((each) => each.id === warning.by);
    const attack = by && warningAttack(after, by, warning);
    if (!by || !attack) {
      return [];
    }
    return [
      attack.says
        ? line('warned_says', { says: attack.says })
        : line(`warned_${attack.kind}`, { who: by.name }),
    ];
  });
  const fallen = now.fighters.flatMap((fighter) => {
    const old = was.fighters.find((each) => each.id === fighter.id);
    return [
      ...(old && fighter.vulnerableUntil !== old.vulnerableUntil
        ? [line('crashed', { who: fighter.name })]
        : []),
      ...(old && fighter.groundedUntil !== old.groundedUntil
        ? [line('grounded', { who: fighter.name })]
        : []),
    ];
  });
  return [...lines, ...fallen];
}

function vanishedLines(before: GameState, was: Fight, now: Fight): Line[] {
  return was.fighters
    .filter(
      (fighter) =>
        fighter.side === 'foes' &&
        !isDown(before, fighter) &&
        !now.fighters.some((each) => each.id === fighter.id),
    )
    .map((fighter) => line('vanished', { name: fighter.name }));
}

export function fighterLines(before: GameState, after: GameState, was: Fight, now: Fight): Line[] {
  return [
    ...summonedLines(was, now),
    ...vanishedLines(before, was, now),
    ...warningLines(after, was, now),
    ...changedLines(before, after, was, now),
  ];
}

function changedLines(before: GameState, after: GameState, was: Fight, now: Fight): Line[] {
  return now.fighters.flatMap((fighter) => {
    const old = was.fighters.find((each) => each.id === fighter.id);
    if (!old) {
      return [];
    }
    const lines: Line[] = [];
    if (isHidden(old) && !isHidden(fighter)) {
      lines.push(line('revealed', { name: fighter.name }));
    }
    if (
      old.source.kind === 'monster' &&
      fighter.source.kind === 'monster' &&
      old.source.template !== fighter.source.template
    ) {
      const form = after.monsters[fighter.source.template]?.name ?? '';
      lines.push(line('boss_changed', { name: fighter.name, form }));
    }
    const change = fighterHealth(after, fighter).current - fighterHealth(before, old).current;
    if (change < 0) {
      lines.push(line('hurt', { name: fighter.name, amount: -change }));
    }
    if (change > 0) {
      lines.push(line('healed', { name: fighter.name, amount: change }));
    }
    if (!isDown(before, old) && isDown(after, fighter)) {
      lines.push(line('fell', { name: fighter.name }));
    }
    return lines;
  });
}

const LONGEST_QUOTE = 160;

function quoted(words: string): string {
  return words.length > LONGEST_QUOTE ? `${words.slice(0, LONGEST_QUOTE - 1)}…` : words;
}

function fighterName(state: GameState, id: string): string {
  return state.fight?.fighters.find((each) => each.id === id)?.name ?? '';
}

function secretLines(before: GameState, after: GameState, fighter: string, tile: Tile): Line[] {
  const map = before.fight ? before.maps[before.fight.map] : undefined;
  const secret = map && secretAt(map, tile);
  const who = fighterName(before, fighter);
  const now = before.fight ? after.maps[before.fight.map] : undefined;
  if (!map || !secret || !now || isSprung(map, secret.id) || !isSprung(now, secret.id)) {
    return [];
  }
  switch (secret.kind) {
    case 'chest':
      return [line('chest_opened', { who })];
    case 'lever':
      return [line('lever_pulled', { who })];
    case 'book':
      return [line('book_read', { who, words: quoted(secret.text ?? '') })];
    case 'mark':
      return [line('mark_read', { who, words: quoted(secret.text ?? '') })];
    case 'trap':
      return [line('trap_disarmed', { who })];
    default:
      return [];
  }
}

function bookLines(before: GameState, after: GameState, tile: Tile): Line[] {
  const map = after.fight ? after.maps[after.fight.map] : undefined;
  const book = map?.secrets.find(
    (each) => each.kind === 'book' && each.tile.x === tile.x && each.tile.y === tile.y,
  );
  const family = book?.teaches ? after.monsterFamilies[book.teaches.family] : undefined;
  return family && after.revealed !== before.revealed
    ? [line('rumour_family', { name: family.name })]
    : [];
}

export function foundLines(before: GameState, after: GameState): Line[] {
  const mapId = after.fight?.map;
  const was = mapId ? before.maps[mapId] : undefined;
  const now = mapId ? after.maps[mapId] : undefined;
  if (!was || !now || was.found === now.found) {
    return [];
  }
  return Object.entries(now.found).flatMap(([secret, finders]) => {
    const old = was.found[secret] ?? [];
    const first = finders.find((who) => !old.includes(who) && who in after.characters);
    return first && old.length === 0
      ? [line('secret_found', { who: characterName(after, first), map: now.id, secret })]
      : [];
  });
}

const BLADES: readonly string[] = ['sword', 'dagger', 'axe', 'spear', 'whip'];

const SHOTS: readonly string[] = ['bow', 'crossbow', 'sling'];

function attackSound(
  state: GameState,
  being: Character,
  choice: AttackChoice,
  weaponry: Weaponry,
): string {
  const effect = weaponry.skill.effect;
  if (effect === 'heal' || effect === 'restore' || effect === 'revive') {
    return 'heal';
  }
  if (choice.kind === 'weapon') {
    const piece = being.weapons[choice.weapon];
    const icon = piece ? state.weapons[piece.weapon]?.icon : undefined;
    if (icon && BLADES.includes(icon)) {
      return 'blade';
    }
    if (icon && SHOTS.includes(icon)) {
      return 'bow';
    }
    return icon === 'staff' && weaponry.skill.area !== 'single' ? 'magic' : 'blunt';
  }
  if (weaponry.skill.area === 'blast' || weaponry.skill.area === 'line') {
    return 'magic';
  }
  if (weaponry.skill.area === 'ray') {
    return 'bow';
  }
  return weaponry.range > 1 ? 'bow' : 'blunt';
}

function hitKind(precise: boolean, hit: Hit): LogKind {
  if (precise) {
    return hit.hit ? 'attack_precise_hit' : 'attack_precise_miss';
  }
  return hit.hit ? 'attack_hit' : 'attack_miss';
}

function attackLine(state: GameState, action: Extract<Action, { type: 'attack' }>): Line[] {
  const fight = state.fight;
  const user: Fighter | undefined = fight?.fighters.find((each) => each.id === action.fighter);
  const being = user && beingOfFighter(state, user);
  const weaponry = being && weaponryOf(state, being, action.choice);
  if (!user || !weaponry) {
    return [];
  }
  const map = fight ? state.maps[fight.map] : undefined;
  const silent =
    fight !== null &&
    map !== undefined &&
    isThrowing(weaponry) &&
    attackTargets(state, fight, map, user, action.target, weaponry).length === 0;
  if (silent) {
    return [line('skill_used', { who: user.name, skill: weaponry.name })];
  }
  const precision = precisionOf(state, user, weaponry);
  const sound = attackSound(state, being, action.choice, weaponry);
  const hidden = fight && !partySees(state, fight, user);
  if (hidden) {
    return [
      line('attack_unseen', { sound }),
      line(
        'attack',
        { who: user.name, skill: weaponry.name, face: action.face, sound },
        { secret: true },
      ),
    ];
  }
  const outcome =
    fight && map
      ? resolveSkill(state, fight, map, user, action.target, weaponry, action.face)
      : null;
  const rolled = outcome?.rolled ? outcome.hits.filter((hit) => hit.armourClass !== undefined) : [];
  if (rolled.length > 0) {
    return rolled.map((hit, index) =>
      line(hitKind(precision !== 0, hit), {
        who: user.name,
        target: fighterName(state, hit.fighter),
        skill: weaponry.name,
        face: action.face,
        precision,
        total: action.face + precision,
        armour: hit.armourClass ?? 0,
        ...(index === 0 ? { sound } : {}),
      }),
    );
  }
  return [
    precision === 0
      ? line('attack', { who: user.name, skill: weaponry.name, face: action.face, sound })
      : line('attack_precise', {
          who: user.name,
          skill: weaponry.name,
          face: action.face,
          precision,
          total: action.face + precision,
          sound,
        }),
  ];
}

function challengeName(state: GameState, id: string): string {
  return (
    Object.values(state.maps)
      .flatMap((map) => map.people)
      .flatMap((person) => person.challenges ?? [])
      .find((challenge) => challenge.id === id)?.name ?? ''
  );
}

function challengeLines(before: GameState, after: GameState, fight: Fight): Line[] {
  const id = fight.practice ?? '';
  const name = challengeName(before, id);
  if (fightResult(before, fight) !== 'won') {
    return [line('challenge_lost', { name })];
  }
  const first =
    !(before.progress.arena ?? []).includes(id) && (after.progress.arena ?? []).includes(id);
  const pieces = after.spoils.slice(before.spoils.length);
  return first
    ? [line('challenge_first', { name }, { pieces })]
    : [line('challenge_won', { name })];
}

export function fightLines(before: GameState, after: GameState, action: Action): Line[] | null {
  if (
    (action.type === 'endFight' || action.type === 'endEncounter') &&
    before.fight?.practice !== undefined &&
    after !== before
  ) {
    return challengeLines(before, after, before.fight);
  }
  switch (action.type) {
    case 'startChallenge': {
      const id = after.fight?.practice;
      return id !== undefined && after !== before
        ? [line('challenge_started', { name: challengeName(after, id) })]
        : [];
    }
    case 'useSecret':
      return [
        ...secretLines(before, after, action.fighter, action.tile),
        ...bookLines(before, after, action.tile),
      ];
    case 'disarmTrap':
    case 'readMark':
      return secretLines(before, after, action.fighter, action.tile);
    case 'useDevice': {
      const device =
        after.fight &&
        after.maps[after.fight.map]?.devices?.find((each) => each.id === action.device);
      return device && after !== before
        ? [line(`device_${device.kind}`, { who: fighterName(after, action.fighter) })]
        : [];
    }
    case 'startFight': {
      const map = after.maps[action.map];
      return [line(action.exploring ? 'explore_start' : 'fight_start', { map: map?.name ?? '' })];
    }
    case 'beginCombat':
      return [line('combat_begins')];
    case 'rollInitiative': {
      const fight = after.fight;
      if (!fight || fight.exploring) {
        return [];
      }
      const ordered = fight.order.flatMap((id) => {
        const found = fight.fighters.find((each) => each.id === id);
        return found ? [found] : [];
      });
      const named = (fighters: readonly Fighter[]) =>
        fighters.map((each) => `${each.name} ${each.initiative}`).join(', ');
      const seen = ordered.filter((each) => partySees(after, fight, each));
      const unseen = ordered.length - seen.length;
      return unseen === 0
        ? [line('initiative', { order: named(ordered) })]
        : [
            line('initiative_unseen', { order: named(seen), unseen }),
            line('initiative', { order: named(ordered) }, { secret: true }),
          ];
    }
    case 'attack':
      return attackLine(before, action);
    case 'endFight': {
      const fight = before.fight;
      if (!fight) {
        return [];
      }
      const result = fightResult(before, fight);
      const end = fight.exploring
        ? line('explore_end')
        : line(result === 'lost' ? 'lost' : result === 'won' ? 'won' : 'fight_stopped', {
            map: before.maps[fight.map]?.name ?? '',
          });
      const won = after.spoils.slice(before.spoils.length);
      return won.length > 0 ? [end, line('loot', {}, { pieces: won })] : [end];
    }
    case 'endEncounter': {
      if (!after.fight?.exploring || before.fight?.exploring) {
        return [];
      }
      const won = after.spoils.slice(before.spoils.length);
      const end = line('encounter_won');
      return won.length > 0 ? [end, line('loot', {}, { pieces: won })] : [end];
    }
    default:
      return null;
  }
}
