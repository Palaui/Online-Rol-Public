import { LONGEST_NAME } from '../gems/editing.ts';
import { isRoomStyle, ROOM_STYLES } from '../home/roomStyles.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { isBackdrop } from './lookMarks.ts';
import { isTokenShape } from './lookShapes.ts';
import {
  defaultFoeFace,
  FREE_PARTS,
  isPortrait,
  PERSON_PARTS,
  type PersonFace,
  type PersonPart,
  type Portrait,
  startingFace,
} from './portrait.ts';

export interface CharacterLook {
  readonly icon: string;
  readonly initials: string;
  readonly colour: string;
  readonly frame: string;
  readonly effect: string;
  readonly background?: string;
  readonly portrait?: Portrait;
}

export const LOOK_KINDS = [
  'icon',
  'colour',
  'frame',
  'effect',
  'face',
  'background',
  'room',
] as const;

export const EFFECTS = ['glow', 'sparkles', 'embers', 'snow'] as const;

export type LookKind = (typeof LOOK_KINDS)[number];

export interface LookReward {
  readonly kind: 'monster' | 'place' | 'arena';
  readonly id: string;
}

export interface Look {
  readonly id: string;
  readonly name: string;
  readonly kind: LookKind;
  readonly style: string;
  readonly reward: LookReward | null;
  readonly craft?: number;
}

interface LookColour {
  readonly base: string;
  readonly shine: string | null;
}

export type FrameMark = (
  | { readonly kind: 'ring'; readonly scale: number; readonly width: number }
  | { readonly kind: 'dots'; readonly scale: number; readonly every: number; readonly size: number }
  | {
      readonly kind: 'spikes';
      readonly scale: number;
      readonly every: number;
      readonly length: number;
    }
) & { readonly colour?: string };

interface Frame {
  readonly colour: string | null;
  readonly marks: readonly FrameMark[];
}

export const FREE_ICONS = ['circle', 'shield', 'sword', 'bow'] as const;

export const PLAIN_ICONS = [
  ...FREE_ICONS,
  'cross',
  'violin',
  'star',
  'moon',
  'flame',
  'leaf',
  'heart',
  'gem',
] as const;

export const PLAIN_COLOUR_NAMES = [
  'gold',
  'red',
  'orange',
  'green',
  'teal',
  'blue',
  'purple',
  'pink',
  'white',
  'brown',
] as const;
type PlainColour = (typeof PLAIN_COLOUR_NAMES)[number];

const FREE_COLOUR_NAMES: readonly PlainColour[] = ['gold', 'red', 'green', 'blue'];

const PLAIN_COLOURS: Readonly<Record<PlainColour, string>> = {
  gold: '#f6d77a',
  red: '#e2574c',
  orange: '#f0954a',
  green: '#6cc46a',
  teal: '#4fc2b4',
  blue: '#5b9be6',
  purple: '#a77be0',
  pink: '#ef8ab8',
  white: '#eef0f4',
  brown: '#b68a5e',
};

const SPECIAL_COLOURS: Readonly<Record<string, LookColour>> = {
  silver: { base: '#c9d1dc', shine: '#ffffff' },
  goldLeaf: { base: '#e8bd4a', shine: '#fff3c4' },
  fire: { base: '#ff7a2e', shine: '#ffd04a' },
  frost: { base: '#7fd3ff', shine: '#e6f8ff' },
  shadow: { base: '#8a6be0', shine: '#2b1f4a' },
  emerald: { base: '#2fbf71', shine: '#b8ffd8' },
  ruby: { base: '#c8213f', shine: '#ff9fb2' },
  sapphire: { base: '#2456c9', shine: '#a9c8ff' },
  amethyst: { base: '#8c4fd1', shine: '#e2c6ff' },
  topaz: { base: '#e8a23a', shine: '#fff0b8' },
};

const FRAMES: Readonly<Record<string, Frame>> = {
  gold: {
    colour: '#f6d77a',
    marks: [
      { kind: 'ring', scale: 1.24, width: 0.08 },
      { kind: 'ring', scale: 1.36, width: 0.05 },
    ],
  },
  ivy: {
    colour: '#6cc46a',
    marks: [
      { kind: 'ring', scale: 1.24, width: 0.05 },
      { kind: 'dots', scale: 1.24, every: 3, size: 0.11 },
    ],
  },
  flames: {
    colour: '#ff8a3a',
    marks: [{ kind: 'spikes', scale: 1.14, every: 2, length: 0.32 }],
  },
  guild: {
    colour: '#d9b85c',
    marks: [
      { kind: 'ring', scale: 1.22, width: 0.07 },
      { kind: 'dots', scale: 1.34, every: 2, size: 0.07 },
    ],
  },
  frost: {
    colour: '#bfe9ff',
    marks: [
      { kind: 'ring', scale: 1.22, width: 0.05 },
      { kind: 'spikes', scale: 1.22, every: 4, length: 0.2 },
    ],
  },
  pearls: {
    colour: '#f4efe6',
    marks: [{ kind: 'dots', scale: 1.22, every: 1, size: 0.07 }],
  },
  filigree: {
    colour: null,
    marks: [
      { kind: 'ring', scale: 1.2, width: 0.035 },
      { kind: 'ring', scale: 1.32, width: 0.035 },
      { kind: 'dots', scale: 1.26, every: 3, size: 0.06 },
    ],
  },
  jewelled: {
    colour: null,
    marks: [
      { kind: 'ring', scale: 1.24, width: 0.07 },
      { kind: 'dots', scale: 1.24, every: 6, size: 0.12, colour: '#d9f3ff' },
    ],
  },
};

export const DEFAULT_LOOK: CharacterLook = {
  icon: 'circle',
  initials: '',
  colour: 'gold',
  frame: '',
  effect: '',
};
export const MOST_INITIALS = 2;

export function lookOf(character: Character | undefined): CharacterLook {
  return character?.look ?? DEFAULT_LOOK;
}

export function lookColour(colour: string): LookColour | null {
  const plain = PLAIN_COLOUR_NAMES.find((name) => name === colour);
  return plain ? { base: PLAIN_COLOURS[plain], shine: null } : (SPECIAL_COLOURS[colour] ?? null);
}

export function colourOf(look: CharacterLook): string {
  return lookColour(look.colour)?.base ?? PLAIN_COLOURS.gold;
}

export function shineOf(look: CharacterLook): string | null {
  return lookColour(look.colour)?.shine ?? null;
}

export function frameOf(look: CharacterLook): Frame | null {
  return FRAMES[look.frame] ?? null;
}

export function markColour(look: CharacterLook, frame: Frame, mark: FrameMark): string {
  return mark.colour ?? frame.colour ?? colourOf(look);
}

export function styleExists(kind: LookKind, style: string): boolean {
  switch (kind) {
    case 'icon':
      return isTokenShape(style);
    case 'colour':
      return lookColour(style) !== null;
    case 'frame':
      return style in FRAMES;
    case 'effect':
      return (EFFECTS as readonly string[]).includes(style);
    case 'face':
      return FACE_STYLES.includes(style);
    case 'background':
      return isBackdrop(style);
    case 'room':
      return isRoomStyle(style);
  }
}

function ownedLooks(state: GameState, character: Character | undefined): Look[] {
  const ids = new Set([
    ...(character?.owned ?? []),
    ...(character ? (state.home.crafted ?? []) : []),
  ]);
  return [...ids].flatMap((id) => {
    const look = state.looks[id];
    return look ? [look] : [];
  });
}

export function stylesFor(
  state: GameState,
  character: Character | undefined,
  kind: LookKind,
): string[] {
  const free: readonly string[] =
    kind === 'icon'
      ? FREE_ICONS
      : kind === 'colour'
        ? FREE_COLOUR_NAMES
        : kind === 'face'
          ? []
          : [''];

  const owned = ownedLooks(state, character)
    .filter((look) => look.kind === kind)
    .map((look) => look.style);
  return [...new Set([...free, ...owned])];
}

export function faceOptions(
  state: GameState,
  character: Character | undefined,
  part: PersonPart,
): string[] {
  const owned = ownedLooks(state, character)
    .filter((look) => look.kind === 'face')
    .flatMap((look) => {
      const [ownedPart, option] = look.style.split(':');
      return ownedPart === part && option !== undefined ? [option] : [];
    });
  const worn = character?.look?.portrait;
  const wearing: readonly string[] = worn?.kind === 'person' ? [worn[part]] : [];
  return (PERSON_PARTS[part] as readonly string[]).filter(
    (option) =>
      FREE_PARTS[part].includes(option) || owned.includes(option) || wearing.includes(option),
  );
}

function portraitAllowed(state: GameState, character: Character, portrait: Portrait): boolean {
  if (!isPortrait(portrait)) {
    return false;
  }
  if (portrait.kind === 'creature') {
    return JSON.stringify(character.look?.portrait) === JSON.stringify(portrait);
  }
  return (Object.keys(PERSON_PARTS) as PersonPart[]).every((part) =>
    faceOptions(state, character, part).includes(portrait[part]),
  );
}

function styleAllowed(
  state: GameState,
  character: Character,
  kind: Exclude<LookKind, 'face' | 'room'>,
  style: string,
): boolean {
  return (
    stylesFor(state, character, kind).includes(style) || (character.look?.[kind] ?? '') === style
  );
}

export function cleanInitials(initials: string): string {
  return [...initials.trim().toUpperCase()].slice(0, MOST_INITIALS).join('');
}

export function initialsOf(look: CharacterLook): string {
  return look.initials;
}

export function mayRestyle(state: GameState, character: string): boolean {
  return (
    state.profile === 'master' || state.playMode === 'videogame' || state.selected === character
  );
}

export function lookFits(
  state: GameState,
  character: Character,
  look: CharacterLook,
  name: string,
): boolean {
  const trimmed = name.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= LONGEST_NAME &&
    styleAllowed(state, character, 'icon', look.icon) &&
    styleAllowed(state, character, 'colour', look.colour) &&
    styleAllowed(state, character, 'frame', look.frame) &&
    styleAllowed(state, character, 'effect', look.effect) &&
    styleAllowed(state, character, 'background', look.background ?? '') &&
    cleanInitials(look.initials) === look.initials &&
    (look.portrait === undefined || portraitAllowed(state, character, look.portrait))
  );
}

export function withoutFacePart(face: PersonFace, part: PersonPart, key: string): PersonFace {
  return { ...face, [part]: startingFace(key)[part] };
}

export function specialStyles(kind: LookKind): string[] {
  return kind === 'face'
    ? [...FACE_STYLES]
    : kind === 'room'
      ? Object.keys(ROOM_STYLES)
      : [...SPECIAL_STYLES[kind]];
}

const FACE_STYLES: readonly string[] = (Object.keys(PERSON_PARTS) as PersonPart[]).flatMap((part) =>
  (PERSON_PARTS[part] as readonly string[]).map((option) => faceStyle(part, option)),
);

export function faceStyle(part: PersonPart, option: string): string {
  return `${part}:${option}`;
}

export function faceOf(
  style: string,
): { readonly part: PersonPart; readonly option: string } | null {
  const [part, option] = style.split(':');
  return part !== undefined &&
    option !== undefined &&
    part in PERSON_PARTS &&
    FACE_STYLES.includes(style)
    ? { part: part as PersonPart, option }
    : null;
}

export function faceLock(
  state: GameState,
  character: Character | undefined,
  part: PersonPart,
  option: string,
): Look | null {
  const style = faceStyle(part, option);
  const look = Object.values(state.looks).find(
    (each) => each.kind === 'face' && each.style === style,
  );
  return look && !character?.owned?.includes(look.id) ? look : null;
}

export const SPECIAL_ICONS = [
  'crown',
  'tower',
  'sun',
  'hourglass',
  'eye',
  'skull',
  'horns',
  'web',
  'square',
  'oval',
  'hexagon',
  'diamond',
] as const;

export const SPECIAL_COLOUR_NAMES = [
  'silver',
  'goldLeaf',
  'fire',
  'frost',
  'shadow',
  'emerald',
  'ruby',
  'sapphire',
  'amethyst',
  'topaz',
] as const;

export const SPECIAL_STYLES = {
  icon: [
    ...PLAIN_ICONS.filter((icon) => !(FREE_ICONS as readonly string[]).includes(icon)),
    ...SPECIAL_ICONS,
  ],
  colour: [
    ...PLAIN_COLOUR_NAMES.filter((colour) => !FREE_COLOUR_NAMES.includes(colour)),
    ...SPECIAL_COLOUR_NAMES,
  ],
  frame: ['gold', 'ivy', 'flames', 'frost', 'guild', 'pearls', 'filigree', 'jewelled'],
  effect: ['glow', 'sparkles', 'embers', 'snow'],
  background: [
    'night',
    'wine',
    'forest',
    'dots',
    'checks',
    'stars',
    'twinkle',
    'embers',
    'snowfall',
  ],
} as const;

export const FOE_LOOK: CharacterLook = {
  icon: 'circle',
  initials: '',
  colour: 'red',
  frame: '',
  effect: '',
};

export function allStyles(kind: LookKind): string[] {
  switch (kind) {
    case 'icon':
      return [...FREE_ICONS, ...SPECIAL_STYLES.icon];
    case 'colour':
      return [...FREE_COLOUR_NAMES, ...SPECIAL_STYLES.colour];
    case 'frame':
      return ['', ...SPECIAL_STYLES.frame];
    case 'effect':
      return ['', ...SPECIAL_STYLES.effect];
    case 'face':
      return [...FACE_STYLES];
    case 'background':
      return ['', ...SPECIAL_STYLES.background];
    case 'room':
      return ['', ...Object.keys(ROOM_STYLES)];
  }
}

export function monsterLookFits(look: CharacterLook): boolean {
  return (
    allStyles('icon').includes(look.icon) &&
    allStyles('colour').includes(look.colour) &&
    allStyles('frame').includes(look.frame) &&
    allStyles('effect').includes(look.effect) &&
    allStyles('background').includes(look.background ?? '') &&
    cleanInitials(look.initials) === look.initials &&
    (look.portrait === undefined || isPortrait(look.portrait))
  );
}

export function foeLabel(look: CharacterLook, name: string): string {
  const copy = /\d+$/.exec(name)?.[0] ?? '';
  const initials = look.initials || (copy ? name.charAt(0).toUpperCase() : '');
  return `${initials}${copy}`;
}

export function portraitOf(look: CharacterLook, key: string, foe: boolean): Portrait {
  return look.portrait ?? (foe ? defaultFoeFace(key) : startingFace(key));
}
