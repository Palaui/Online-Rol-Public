export const MOST_DICE = 20;
export const MOST_SIDES = 1000;
export const LARGEST_MODIFIER = 999;
export const LONGEST_REASON = 80;
export const KEPT_ROLLS = 1000;
const ROLLS_SHOWN_TO_PLAYERS = 10;
export const USUAL_SIDES: readonly number[] = [4, 6, 8, 10, 12, 20, 100];
const CRITICAL_SIDES = 20;
const CRITICAL_SHIFT = 3;
const CHECK_DICE = 4;
const CHECK_SIDES = 5;
const FUMBLE_AT = 7;
const CRITICAL_AT = 17;

export interface DiceSpec {
  readonly count: number;
  readonly sides: number;
  readonly modifier: number;
}

interface RollPart {
  readonly key: string;
  readonly value: number;
}

interface RollAgainst {
  readonly key: 'armourClass' | 'difficulty';
  readonly value: number;
}

export interface Roll {
  readonly who: string;
  readonly at: number;
  readonly reason: string;
  readonly spec: DiceSpec;
  readonly faces: readonly number[];
  readonly parts?: readonly RollPart[];
  readonly against?: RollAgainst;
  readonly hit?: boolean;
  readonly unseen?: boolean;
  readonly plain?: true;
}

export const D20 = { count: 1, sides: 20, modifier: 0 } as const;

export function whole(value: number, lowest: number, highest: number): boolean {
  return Number.isInteger(value) && value >= lowest && value <= highest;
}

function diceFit(spec: DiceSpec): boolean {
  return (
    whole(spec.count, 1, MOST_DICE) &&
    whole(spec.sides, 2, MOST_SIDES) &&
    whole(spec.modifier, -LARGEST_MODIFIER, LARGEST_MODIFIER)
  );
}

function rollUniform(sides: number, random: () => number): number {
  return Math.min(sides, Math.floor(random() * sides) + 1);
}

export function rollCheck(random: () => number): number {
  return Array.from({ length: CHECK_DICE }, () => rollUniform(CHECK_SIDES, random)).reduce(
    (sum, face) => sum + face,
    0,
  );
}

export const CHECK_FACES: readonly number[] = Array.from(
  { length: CHECK_SIDES ** CHECK_DICE },
  (_, index) =>
    Array.from(
      { length: CHECK_DICE },
      (__, die) => (Math.floor(index / CHECK_SIDES ** die) % CHECK_SIDES) + 1,
    ).reduce((sum, face) => sum + face, 0),
);

export function rollFaces(spec: DiceSpec, random: () => number): number[] {
  return Array.from({ length: spec.count }, () =>
    spec.sides === CRITICAL_SIDES ? rollCheck(random) : rollUniform(spec.sides, random),
  );
}

function isCritical(spec: DiceSpec, face: number): 'high' | 'low' | null {
  if (spec.sides !== CRITICAL_SIDES) {
    return null;
  }
  if (face >= CRITICAL_AT) {
    return 'high';
  }
  return face <= FUMBLE_AT ? 'low' : null;
}

export function criticalOf(
  roll: Pick<Roll, 'spec' | 'plain'>,
  face: number,
): 'high' | 'low' | null {
  return roll.plain ? null : isCritical(roll.spec, face);
}

export function hiddenShift(roll: Pick<Roll, 'spec' | 'faces'>): number {
  return roll.faces.reduce((shift, face) => {
    const critical = isCritical(roll.spec, face);
    if (critical === 'high') {
      return shift + CRITICAL_SHIFT;
    }
    return critical === 'low' ? shift - CRITICAL_SHIFT : shift;
  }, 0);
}

export function shownTotal(roll: Pick<Roll, 'spec' | 'faces'>): number {
  return roll.faces.reduce((sum, face) => sum + face, 0) + roll.spec.modifier;
}

export function realTotal(roll: Pick<Roll, 'spec' | 'faces'>): number {
  return shownTotal(roll) + hiddenShift(roll);
}

export function notation(spec: DiceSpec): string {
  const modifier =
    spec.modifier === 0 ? '' : spec.modifier > 0 ? `+${spec.modifier}` : `${spec.modifier}`;
  return `${spec.count}d${spec.sides}${modifier}`;
}

export function parseNotation(written: string): DiceSpec | null {
  const match = /^\s*(\d*)\s*d\s*(\d+)\s*(?:([+-])\s*(\d+))?\s*$/i.exec(written);
  if (!match) {
    return null;
  }
  const [, count, sides, sign, amount] = match;
  const spec = {
    count: count ? Number(count) : 1,
    sides: Number(sides),
    modifier: amount ? Number(amount) * (sign === '-' ? -1 : 1) : 0,
  };
  return diceFit(spec) ? spec : null;
}

export function rollFits(roll: Roll): boolean {
  return (
    diceFit(roll.spec) &&
    roll.faces.length === roll.spec.count &&
    roll.faces.every((face) => whole(face, 1, roll.spec.sides)) &&
    roll.reason.length <= LONGEST_REASON &&
    roll.who.length > 0 &&
    Number.isFinite(roll.at)
  );
}

export function withRoll(rolls: readonly Roll[], roll: Roll): Roll[] {
  return [...rolls, roll].slice(-KEPT_ROLLS);
}

export function rollsFor(rolls: readonly Roll[], isMaster: boolean): readonly Roll[] {
  return isMaster ? rolls : rolls.filter((roll) => !roll.unseen).slice(-ROLLS_SHOWN_TO_PLAYERS);
}
