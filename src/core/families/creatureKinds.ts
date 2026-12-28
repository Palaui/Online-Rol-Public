export const CREATURE_KINDS = ['beasts', 'folk', 'dead', 'vein', 'threats'] as const;

export type CreatureKind = (typeof CREATURE_KINDS)[number];

export const FIRST_CREATURE_KIND: CreatureKind = 'beasts';

export function isCreatureKind(value: unknown): value is CreatureKind {
  return CREATURE_KINDS.includes(value as CreatureKind);
}

export function creatureKindOf(
  family: { readonly creature?: CreatureKind } | undefined,
): CreatureKind {
  return family && isCreatureKind(family.creature) ? family.creature : FIRST_CREATURE_KIND;
}
