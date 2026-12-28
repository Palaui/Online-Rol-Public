import { hash } from '../noise.ts';

export const SKINS = {
  pale: '#f3d9c6',
  fair: '#f1c9a5',
  tan: '#d9a777',
  brown: '#a86f48',
  dark: '#6e4630',
  green: '#8fbf7a',
  grey: '#a9b0b8',
  blue: '#8fb6d8',
} as const;
type Skin = keyof typeof SKINS;

export const HAIR_COLOURS = {
  black: '#2a2420',
  brown: '#5a3b24',
  auburn: '#8a3f22',
  red: '#c0502a',
  blond: '#e0c06a',
  white: '#ecebe6',
  grey: '#9a9a9a',
  blue: '#4a7fd0',
  green: '#4f9a5a',
  purple: '#7a4fa0',
  pink: '#e08ab0',
} as const;
type HairColour = keyof typeof HAIR_COLOURS;

export const CLOTHES = {
  gold: '#d9a83a',
  red: '#b83a3a',
  orange: '#d9772e',
  green: '#3f8f4f',
  teal: '#2f8f86',
  blue: '#3a6fb8',
  purple: '#6b3f8f',
  pink: '#c76a9a',
  white: '#e8e4da',
  brown: '#7a5232',
  grey: '#6f7782',
  black: '#2a2a32',
  guild: '#2c4a7a',
} as const;
type Clothes = keyof typeof CLOTHES;

const HAIRS = [
  'bald',
  'short',
  'wavy',
  'curly',
  'long',
  'ponytail',
  'braids',
  'bun',
  'mohawk',
  'spiky',
] as const;
type Hair = (typeof HAIRS)[number];

const BEARDS = ['none', 'stubble', 'short', 'long', 'moustache', 'goatee', 'braided'] as const;
type Beard = (typeof BEARDS)[number];

const EARS = ['round', 'pointy'] as const;
type Ears = (typeof EARS)[number];

const HEADWEARS = [
  'none',
  'hood',
  'cap',
  'helmet',
  'wizard',
  'crown',
  'bandana',
  'circlet',
  'horns',
  'feather',
  'beret',
  'wolfHood',
  'merchantHat',
] as const;
type Headwear = (typeof HEADWEARS)[number];

const MARKS = [
  'none',
  'scar',
  'eyepatch',
  'freckles',
  'warpaint',
  'tattoo',
  'glasses',
  'wolfEyes',
  'ghostEyes',
] as const;
type FaceMark = (typeof MARKS)[number];

export const CREATURES = [
  'wolf',
  'bat',
  'spider',
  'skeleton',
  'frog',
  'snake',
  'goat',
  'imp',
  'wisp',
  'crystal',
  'beetle',
  'eye',
] as const;
export type Creature = (typeof CREATURES)[number];

export interface PersonFace {
  readonly kind: 'person';
  readonly skin: Skin;
  readonly hair: Hair;
  readonly hairColour: HairColour;
  readonly beard: Beard;
  readonly ears: Ears;
  readonly headwear: Headwear;
  readonly mark: FaceMark;
  readonly clothes: Clothes;
}

interface CreatureFace {
  readonly kind: 'creature';
  readonly creature: Creature;
}

export type Portrait = PersonFace | CreatureFace;

export const PERSON_PARTS = {
  skin: Object.keys(SKINS) as readonly Skin[],
  hair: HAIRS,
  hairColour: Object.keys(HAIR_COLOURS) as readonly HairColour[],
  beard: BEARDS,
  ears: EARS,
  headwear: HEADWEARS,
  mark: MARKS,
  clothes: Object.keys(CLOTHES) as readonly Clothes[],
} as const;
export type PersonPart = keyof typeof PERSON_PARTS;

function pick<T>(list: readonly T[], seed: number, salt: number, fallback: T): T {
  return list[Math.floor(hash(seed, salt, 390) * list.length)] ?? fallback;
}

function seedOf(id: string): number {
  let seed = 0;
  for (const letter of id) {
    seed = (seed * 31 + letter.charCodeAt(0)) % 100_003;
  }
  return seed;
}

const COMMON_SKINS: readonly Skin[] = ['pale', 'fair', 'tan', 'brown', 'dark'];
const COMMON_HAIR: readonly HairColour[] = ['black', 'brown', 'auburn', 'red', 'blond', 'grey'];

export const FREE_PARTS: Readonly<Record<PersonPart, readonly string[]>> = {
  skin: COMMON_SKINS,
  hair: ['bald', 'short', 'long', 'ponytail'],
  hairColour: ['black', 'brown', 'auburn', 'red', 'blond'],
  beard: ['none', 'short'],
  ears: EARS,
  headwear: ['none', 'hood'],
  mark: ['none'],
  clothes: ['brown', 'green', 'blue', 'grey'],
};

export function startingFace(id: string): PersonFace {
  const seed = seedOf(id);
  return {
    kind: 'person',
    skin: pick(COMMON_SKINS, seed, 1, 'fair'),
    hair: pick<Hair>(['short', 'long', 'ponytail'], seed, 2, 'short'),
    hairColour: pick<HairColour>(['black', 'brown', 'auburn', 'red', 'blond'], seed, 3, 'brown'),
    beard: hash(seed, 4, 390) < 0.6 ? 'none' : 'short',
    ears: 'round',
    headwear: 'none',
    mark: 'none',
    clothes: pick<Clothes>(['brown', 'green', 'blue', 'grey'], seed, 6, 'blue'),
  };
}

export function defaultFace(id: string): PersonFace {
  const seed = seedOf(id);
  return {
    kind: 'person',
    skin: pick(COMMON_SKINS, seed, 1, 'fair'),
    hair: pick(HAIRS.slice(1), seed, 2, 'short'),
    hairColour: pick(COMMON_HAIR, seed, 3, 'brown'),
    beard: 'none',
    ears: 'round',
    headwear: 'none',
    mark: 'none',
    clothes: pick(Object.keys(CLOTHES) as Clothes[], seed, 6, 'blue'),
  };
}

const CREATURE_WORDS: readonly (readonly [string, Creature])[] = [
  ['spider', 'spider'],
  ['snake', 'snake'],
  ['beetle', 'beetle'],
  ['wisp', 'wisp'],
  ['guardian', 'crystal'],
  ['heart', 'crystal'],
  ['crystal', 'crystal'],
  ['frog', 'frog'],
  ['toad', 'frog'],
  ['wolf', 'wolf'],
  ['bat', 'bat'],
  ['skeleton', 'skeleton'],
  ['lamp', 'skeleton'],
  ['foreman', 'skeleton'],
  ['goat', 'goat'],
  ['buck', 'goat'],
  ['imp', 'imp'],
  ['engolidor', 'eye'],
];

const PEOPLE_FOES: readonly (readonly [string, Partial<PersonFace>])[] = [
  ['bandit_chief', { headwear: 'feather', clothes: 'red', beard: 'long', mark: 'scar' }],
  ['bandit', { headwear: 'bandana', clothes: 'brown', beard: 'stubble' }],
  ['slinger', { headwear: 'hood', clothes: 'green' }],
  ['order_captain', { headwear: 'helmet', clothes: 'white', beard: 'short' }],
  ['order', { headwear: 'helmet', clothes: 'blue' }],
];

export function defaultFoeFace(id: string): Portrait {
  const creature = CREATURE_WORDS.find(([word]) => id.includes(word));
  if (creature) {
    return { kind: 'creature', creature: creature[1] };
  }
  const person = PEOPLE_FOES.find(([word]) => id.includes(word));
  return { ...defaultFace(id), ...(person?.[1] ?? { headwear: 'hood' }) };
}

export function isPortrait(value: unknown): value is Portrait {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const face = value as Record<string, unknown>;
  if (face.kind === 'creature') {
    return CREATURES.includes(face.creature as Creature);
  }
  return (
    face.kind === 'person' &&
    (Object.keys(PERSON_PARTS) as PersonPart[]).every((part) =>
      (PERSON_PARTS[part] as readonly unknown[]).includes(face[part]),
    )
  );
}
