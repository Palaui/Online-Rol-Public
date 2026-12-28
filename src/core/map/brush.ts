import { type AttackChoice, BARE_HANDS } from '../fight/attackChoices.ts';
import type { GameState } from '../state/gameState.ts';
import type { WorldTerrain } from '../world/worldMap.ts';
import type { DisarmWay, SecretKind, Terrain, Tile, TrapKind } from './battleMap.ts';
import type { FloorMaterial } from './floors.ts';
import type { PropKind } from './props.ts';
import { STARTING_SECRET_DAMAGE, STARTING_SECRET_DIFFICULTY } from './secrets.ts';

export type BrushTool =
  | Terrain
  | 'measure'
  | 'foes'
  | 'vendors'
  | 'people'
  | 'exits'
  | 'secrets'
  | 'props'
  | 'decor'
  | 'floors';
export type SecretTool = SecretKind | 'link' | 'remove' | 'reveal';
type FightMode = 'move' | 'place' | 'reveal';
export const SOUND_LEVELS = ['off', 'soft', 'full'] as const;
export type SoundLevel = (typeof SOUND_LEVELS)[number];

export const TEXT_SIZES = ['small', 'normal', 'large', 'huge'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
export const TEXT_SCALES: Readonly<Record<TextSize, number>> = {
  small: 0.9,
  normal: 1,
  large: 1.2,
  huge: 1.4,
};
export const BOOK_CHAPTERS = [
  'quests',
  'groups',
  'decisions',
  'notes',
  'gems',
  'weapons',
  'bestiary',
  'places',
  'looks',
  'mounts',
] as const;
export type BookChapter = (typeof BOOK_CHAPTERS)[number];

export interface BookPage {
  readonly chapter: BookChapter;
  readonly section: string | null;
  readonly entry: string | null;
}

export type WorldMode = 'travel' | 'terrain' | 'rivers' | 'places' | 'paths' | 'reveal';

const STARTING_MEASURE_MOVEMENT = 3;
export const LARGEST_MEASURE_MOVEMENT = 20;

export interface BrushState {
  readonly tool: BrushTool;
  readonly foeTemplate: string | null;
  readonly foeHidden: number;
  readonly vendor: string | null;
  readonly person: string | null;
  readonly exit: string | null;
  readonly prop: PropKind | null;
  readonly secretTool: SecretTool;
  readonly secretDifficulty: number;
  readonly secretDamage: number;
  readonly secretSize: number;
  readonly trapKind: TrapKind;
  readonly trapDisarm: DisarmWay;
  readonly trapHold: boolean;
  readonly linking: string | null;
  readonly movement: number;
  readonly origin: Tile | null;
  readonly fightMode: FightMode;
  readonly attackChoice: AttackChoice;
  readonly armedFor: string | null;
  readonly placing: string | null;
  readonly roamLeader: string | null;
  readonly focus: { readonly fighter: string | null; readonly count: number };
  readonly scenePreview: GameState | null;
  readonly stageSkips: number;
  readonly sceneAuto: boolean;
  readonly textSize: TextSize;
  readonly lastAttack: string;
  readonly strike: {
    readonly count: number;
    readonly from: Tile | null;
    readonly targets: readonly Tile[];
    readonly ranged: boolean;
    readonly misses: readonly string[];
  };
  readonly playerView: 'fight' | 'sheet' | 'world';
  readonly sheetOpen: boolean;
  readonly masterOpen: boolean;
  readonly mapView: 'world' | 'local';
  readonly worldTool: WorldTerrain | 'look';
  readonly worldBrush: number;
  readonly worldMode: WorldMode;
  readonly pathStart: string | null;
  readonly revealRadius: number;
  readonly autoFoes: boolean;
  readonly arrivalLeft: string | null;
  readonly editorFolded: boolean;
  readonly sound: SoundLevel;
  readonly photoMode: boolean;
  readonly worldFocus: Tile | null;
  readonly page: 'sheet' | 'book' | 'maps' | 'campaigns' | 'options';
  readonly bookPage: BookPage;
  readonly bookTabs: Readonly<Partial<Record<BookChapter, string>>>;
  readonly decorPiece: string | null;
  readonly decorSelected: string | null;
  readonly decorGroup: string;
  readonly hintsSeen: readonly string[];
  readonly decorSearch: string;
  readonly decorSnap: boolean;
  readonly decorSet: string | null;
  readonly decorScatter: string | null;
  readonly floorMaterial: FloorMaterial;
}

export interface Brush {
  get(): BrushState;
  set(change: Partial<BrushState>): void;
  subscribe(listener: (state: BrushState) => void): () => void;
}

export function createBrush(): Brush {
  let state: BrushState = {
    tool: 'measure',
    foeTemplate: null,
    foeHidden: 0,
    vendor: null,
    person: null,
    exit: null,
    prop: 'barrel',
    secretTool: 'door',
    secretDifficulty: STARTING_SECRET_DIFFICULTY,
    secretDamage: STARTING_SECRET_DAMAGE,
    secretSize: 0,
    trapKind: 'spikes',
    trapDisarm: 'near',
    trapHold: false,
    linking: null,
    movement: STARTING_MEASURE_MOVEMENT,
    origin: null,
    fightMode: 'move',
    attackChoice: BARE_HANDS,
    armedFor: null,
    placing: null,
    roamLeader: null,
    focus: { fighter: null, count: 0 },
    scenePreview: null,
    stageSkips: 0,
    sceneAuto: false,
    textSize: 'normal',
    lastAttack: '',
    strike: { count: 0, from: null, targets: [], ranged: false, misses: [] },
    playerView: 'fight',
    sheetOpen: false,
    masterOpen: false,
    mapView: 'local',
    worldTool: 'look',
    worldBrush: 2,
    worldMode: 'travel',
    pathStart: null,
    revealRadius: 3,
    autoFoes: true,
    arrivalLeft: null,
    editorFolded: true,
    sound: 'soft',
    photoMode: false,
    worldFocus: null,
    page: 'sheet',
    bookPage: { chapter: 'gems', section: null, entry: null },
    bookTabs: {},
    decorPiece: null,
    decorSelected: null,
    decorGroup: 'tavern',
    hintsSeen: [],
    decorSearch: '',
    decorSnap: true,
    decorSet: null,
    decorScatter: null,
    floorMaterial: 'stone',
  };
  const listeners = new Set<(state: BrushState) => void>();
  return {
    get: () => state,
    set(change) {
      const keys = Object.keys(change) as (keyof BrushState)[];
      if (keys.every((key) => Object.is(state[key], change[key]))) {
        return;
      }
      state = { ...state, ...change };
      for (const listener of listeners) {
        listener(state);
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
