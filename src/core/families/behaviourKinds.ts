export const BEHAVIOURS = [
  'focusWeak',
  'keepDistance',
  'pushPull',
  'mendAllies',
  'fleeHurt',
] as const;
export type Behaviour = (typeof BEHAVIOURS)[number];

export function isBehaviour(value: unknown): value is Behaviour {
  return BEHAVIOURS.includes(value as Behaviour);
}
