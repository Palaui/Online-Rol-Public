import { type GroundKind, isGroundKind } from '../map/battleMap.ts';
import type { MapDevice } from '../map/devices.ts';
import type { GameState, Monster } from '../state/gameState.ts';
import { MELEE_RANGE } from './attackReach.ts';
import { type Fight, type Fighter, fighterHealth, isDown } from './fight.ts';

interface BossPhase {
  readonly below: number;
  readonly becomes: string;
}

const SHIELDS = ['devices'] as const;
type Shield = (typeof SHIELDS)[number];

interface BossSummon {
  readonly template: string;
  readonly count: number;
  readonly every: number;
  readonly most: number;
  readonly untilDevices?: boolean;
}

const WARNED_KINDS = ['lane', 'ring', 'dive', 'toll', 'blast', 'cross', 'flood'] as const;
type WarnedKind = (typeof WARNED_KINDS)[number];

export interface WarnedAttack {
  readonly kind: WarnedKind;
  readonly every: number;
  readonly damage: number;
  readonly reach: number;
  readonly push?: number;
  readonly pull?: number;
  readonly untilDevices?: boolean;
  readonly count?: number;
  readonly says?: string;
  readonly everyone?: boolean;
  readonly steady?: boolean;
  readonly leaves?: GroundKind;
}

export interface BossRules {
  readonly warned?: WarnedAttack | readonly WarnedAttack[];
  readonly flying?: boolean;
  readonly phases?: readonly BossPhase[];
  readonly summon?: BossSummon;
  readonly bond?: string;
  readonly shield?: Shield;
  readonly exposed?: boolean;
}

const MOST_PHASES = 3;
const MOST_WARNED = 3;

export function warnedAttacks(rules: BossRules | undefined): readonly WarnedAttack[] {
  const warned = rules?.warned;
  if (warned === undefined) {
    return [];
  }
  return Array.isArray(warned) ? warned : [warned as WarnedAttack];
}

function monsterOf(state: GameState, fighter: Fighter): Monster | undefined {
  return fighter.source.kind === 'monster' ? state.monsters[fighter.source.template] : undefined;
}

export function bossRulesOf(state: GameState, fighter: Fighter): BossRules | undefined {
  return monsterOf(state, fighter)?.boss;
}

const MOST_SUMMONED = 6;

function summonFits(state: GameState, summon: BossSummon): boolean {
  return (
    summon.template in state.monsters &&
    [summon.count, summon.every, summon.most].every(
      (number) => Number.isInteger(number) && number >= 1 && number <= MOST_SUMMONED,
    )
  );
}

const LONGEST_WARNED_REACH = 16;
const HARDEST_WARNED_BLOW = 30;
const MOST_BLASTS = 3;
const LONGEST_WARNED_SAYING = 200;

function warnedFits(warned: WarnedAttack): boolean {
  const within = (number: number, most: number) =>
    Number.isInteger(number) && number >= 1 && number <= most;
  return (
    WARNED_KINDS.includes(warned.kind) &&
    within(warned.every, MOST_SUMMONED) &&
    within(warned.damage, HARDEST_WARNED_BLOW) &&
    within(warned.reach, LONGEST_WARNED_REACH) &&
    (warned.push === undefined || within(warned.push, MOST_SUMMONED)) &&
    (warned.pull === undefined || within(warned.pull, MOST_SUMMONED)) &&
    (warned.count === undefined || within(warned.count, MOST_BLASTS)) &&
    (warned.everyone === undefined || typeof warned.everyone === 'boolean') &&
    (warned.steady === undefined || typeof warned.steady === 'boolean') &&
    (warned.leaves === undefined || isGroundKind(warned.leaves)) &&
    (warned.says === undefined ||
      (typeof warned.says === 'string' &&
        warned.says.trim().length > 0 &&
        warned.says.length <= LONGEST_WARNED_SAYING)) &&
    (warned.untilDevices === undefined || typeof warned.untilDevices === 'boolean')
  );
}

export function bossRulesFit(state: GameState, rules: BossRules): boolean {
  const phases = rules.phases ?? [];
  return (
    phases.length <= MOST_PHASES &&
    phases.every(
      (phase) =>
        Number.isInteger(phase.below) &&
        phase.below >= 1 &&
        phase.below <= 99 &&
        phase.becomes in state.monsters,
    ) &&
    (rules.bond === undefined || rules.bond in state.monsters) &&
    (rules.shield === undefined || SHIELDS.includes(rules.shield)) &&
    (rules.summon === undefined || summonFits(state, rules.summon)) &&
    (rules.warned === undefined ||
      (warnedAttacks(rules).length >= 1 &&
        warnedAttacks(rules).length <= MOST_WARNED &&
        warnedAttacks(rules).every(warnedFits))) &&
    (rules.flying === undefined || typeof rules.flying === 'boolean') &&
    (rules.exposed === undefined || typeof rules.exposed === 'boolean')
  );
}

function becoming(fighter: Fighter, template: string): Fighter {
  const origin =
    fighter.origin ?? (fighter.source.kind === 'monster' ? fighter.source.template : undefined);
  return { ...fighter, source: { kind: 'monster', template }, ...(origin ? { origin } : {}) };
}

export function templatesOf(fighter: Fighter): string[] {
  if (fighter.source.kind !== 'monster') {
    return [];
  }
  const template = fighter.source.template;
  return fighter.origin && fighter.origin !== template ? [template, fighter.origin] : [template];
}

export function withPhase(state: GameState, fighter: Fighter): Fighter {
  const phases = bossRulesOf(state, fighter)?.phases ?? [];
  if (phases.length === 0 || isDown(state, fighter)) {
    return fighter;
  }
  const health = fighterHealth(state, fighter);
  const reached = phases
    .filter(
      (phase) =>
        phase.becomes in state.monsters && health.current * 100 <= health.most * phase.below,
    )
    .sort((a, b) => a.below - b.below)[0];
  return reached ? becoming(fighter, reached.becomes) : fighter;
}

export function withBondsBroken(state: GameState, fight: Fight): Fight {
  let changed = false;
  const fighters = fight.fighters.map((fighter) => {
    const bond = bossRulesOf(state, fighter)?.bond;
    if (fighter.source.kind !== 'monster' || !bond || isDown(state, fighter)) {
      return fighter;
    }
    const broken = fight.fighters.some(
      (other) =>
        other.id !== fighter.id &&
        other.source.kind === 'monster' &&
        bossRulesOf(state, other)?.bond === bond &&
        isDown(state, other),
    );
    if (!broken) {
      return fighter;
    }
    changed = true;
    return becoming(fighter, bond);
  });
  return changed ? { ...fight, fighters } : fight;
}

export function devicesOn(state: GameState, fight: Fight): readonly MapDevice[] {
  return state.maps[fight.map]?.devices ?? [];
}

export function deviceUsed(fight: Fight, id: string): boolean {
  return (fight.used ?? []).includes(id);
}

export function devicesLeft(state: GameState, fight: Fight): MapDevice[] {
  return devicesOn(state, fight).filter((device) => !deviceUsed(fight, device.id));
}

export function isShielded(state: GameState, fight: Fight, fighter: Fighter): boolean {
  return bossRulesOf(state, fighter)?.shield === 'devices' && devicesLeft(state, fight).length > 0;
}

export function isFlying(state: GameState, fight: Fight, fighter: Fighter): boolean {
  return bossRulesOf(state, fighter)?.flying === true && fight.round > (fighter.groundedUntil ?? 0);
}

export function isVulnerable(fight: Fight, fighter: Fighter): boolean {
  return fight.round <= (fighter.vulnerableUntil ?? 0);
}

export function damageShare(
  state: GameState,
  fight: Fight,
  target: Fighter,
  range = MELEE_RANGE + 1,
): number {
  if (isShielded(state, fight, target)) {
    return 0;
  }
  if (range <= MELEE_RANGE && isFlying(state, fight, target)) {
    return 0;
  }
  return isVulnerable(fight, target) || bossRulesOf(state, target)?.exposed === true ? 2 : 1;
}
