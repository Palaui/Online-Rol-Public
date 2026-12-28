import { exploredMap, exploringBeside, SERVICE_REACH } from '../fight/reach.ts';
import { MOST_WEAPON_GEM_SLOTS } from '../gems/editing.ts';
import { moneyValue } from '../gems/gems.ts';
import { type Hone, honed } from '../gems/honing.ts';
import { dustOf } from '../gems/tiers.ts';
import { pieceValue } from '../shops/shops.ts';
import type { NewPiece } from '../state/actions.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState, Piece, WeaponPiece } from '../state/gameState.ts';
import { newPieceFor } from '../state/pieces.ts';
import { inVeinHome, VEIN_HOME_MAPS } from '../world/vein.ts';
import { type HomeRoom, homeLevel } from './homeLevels.ts';

export const WORK_ROOMS = ['alchemy', 'forge', 'jewellery', 'kitchen'] as const;
export type WorkRoom = (typeof WORK_ROOMS)[number];

export interface Recipe {
  readonly id: string;
  readonly room: WorkRoom;
  readonly level: number;
  readonly makes: NewPiece | null;
  readonly minutes: number;
  readonly hones?: Hone;
}

export interface Work {
  readonly recipe: string;
  readonly by: string;
  readonly ready: number;
  readonly piece: Piece;
}

export type WorkAction =
  | {
      readonly type: 'startWork';
      readonly character: string;
      readonly recipe: string;
      readonly piece?: number;
    }
  | { readonly type: 'collectWork'; readonly character: string; readonly room: WorkRoom };

export type WorkProblem =
  | 'not_here'
  | 'level'
  | 'busy'
  | 'dust'
  | 'no_room'
  | 'not_ready'
  | 'no_weapon'
  | 'no_gem';

const HOUR = 60;
const DUST_SHARE = 0.75;
export const HIGHEST_DUST = 3;
const DAY_HOURS = 24;
const HIGHEST_FORGED = 4;
export const SLOT_RECIPE = 'slot';
const SLOT_LEVEL = 2;
const SLOT_HOURS = 72;
const HONES: readonly { readonly hone: Hone; readonly level: number; readonly hours: number }[] = [
  { hone: 'initiative', level: 2, hours: 48 },
  { hone: 'perception', level: 2, hours: 48 },
  { hone: 'armourClass', level: 2, hours: 48 },
  { hone: 'armourClassReduction', level: 3, hours: 72 },
  { hone: 'damage', level: 3, hours: 72 },
  { hone: 'sureFooted', level: 4, hours: 96 },
];

const ALCHEMY_RECIPES: readonly Recipe[] = [
  { id: 'potion_white', gem: 'gem_consumable_potion', level: 1, hours: 8 },
  { id: 'potion_green', gem: 'gem_consumable_potion_green', level: 1, hours: 16 },
  { id: 'grenade_fire', gem: 'gem_consumable_grenade_fire', level: 2, hours: 12 },
  { id: 'grenade_ice', gem: 'gem_consumable_grenade_ice', level: 2, hours: 12 },
  { id: 'potion_blue', gem: 'gem_consumable_potion_blue', level: 3, hours: 32 },
  { id: 'smoke_bomb', gem: 'gem_consumable_smoke_bomb', level: 3, hours: 24 },
  { id: 'antidote', gem: 'gem_consumable_antidote', level: 3, hours: 24 },
  { id: 'potion_purple', gem: 'gem_consumable_potion_purple', level: 4, hours: 64 },
  { id: 'potion_orange', gem: 'gem_consumable_potion_orange', level: 5, hours: 128 },
].map(
  ({ id, gem, level, hours }): Recipe => ({
    id,
    room: 'alchemy',
    level,
    makes: { kind: 'gem', gem },
    minutes: hours * HOUR,
  }),
);

const KITCHEN_RECIPES: readonly Recipe[] = [
  { id: 'meal_ration', gem: 'gem_food_ration', level: 1, hours: 2 },
  { id: 'meal_escudella', gem: 'gem_food_escudella', level: 1, hours: 4 },
  { id: 'meal_coca', gem: 'gem_food_coca', level: 2, hours: 6 },
  { id: 'meal_mel_mato', gem: 'gem_food_mel_mato', level: 3, hours: 8 },
].map(
  ({ id, gem, level, hours }): Recipe => ({
    id,
    room: 'kitchen',
    level,
    makes: { kind: 'gem', gem },
    minutes: hours * HOUR,
  }),
);

const JEWELLERY_RECIPES: readonly Recipe[] = HONES.map(
  ({ hone, level, hours }): Recipe => ({
    id: `hone:${hone}`,
    room: 'jewellery',
    level,
    makes: null,
    minutes: hours * HOUR,
    hones: hone,
  }),
);

export function isWorkRoom(value: unknown): value is WorkRoom {
  return WORK_ROOMS.some((room) => room === value);
}

function forgeRecipes(state: GameState): Recipe[] {
  const weapons = Object.values(state.weapons)
    .filter((weapon) => !weapon.unique && weapon.rarity <= HIGHEST_FORGED)
    .sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name));
  return [
    { id: SLOT_RECIPE, room: 'forge', level: SLOT_LEVEL, makes: null, minutes: SLOT_HOURS * HOUR },
    ...weapons.map(
      (weapon): Recipe => ({
        id: `weapon:${weapon.id}`,
        room: 'forge',
        level: weapon.rarity + 1,
        makes: { kind: 'weapon', weapon: weapon.id },
        minutes: DAY_HOURS * 2 ** weapon.rarity * HOUR,
      }),
    ),
  ];
}

export function recipesFor(state: GameState, room: WorkRoom): Recipe[] {
  if (room === 'forge') {
    return forgeRecipes(state);
  }
  if (room === 'jewellery') {
    return [...JEWELLERY_RECIPES];
  }
  return (room === 'kitchen' ? KITCHEN_RECIPES : ALCHEMY_RECIPES).filter(
    (recipe) => recipe.makes?.kind === 'gem' && recipe.makes.gem in state.gems,
  );
}

export function recipeOf(state: GameState, id: string): Recipe | undefined {
  return WORK_ROOMS.flatMap((room) => recipesFor(state, room)).find((recipe) => recipe.id === id);
}

function mostSlots(rarity: number): number {
  return Math.min(MOST_WEAPON_GEM_SLOTS, rarity + 2);
}

export function slotted(state: GameState, piece: Piece | null | undefined): WeaponPiece | null {
  const weapon = piece?.kind === 'weapon' ? state.weapons[piece.weapon] : undefined;
  if (
    !weapon ||
    piece?.kind !== 'weapon' ||
    piece.extraSlot ||
    piece.gems.length >= mostSlots(weapon.rarity)
  ) {
    return null;
  }
  return { ...piece, gems: [...piece.gems, null], extraSlot: true };
}

function rarityOf(state: GameState, piece: Piece): number {
  if (piece.kind === 'gem') {
    return state.gems[piece.gem]?.rarity ?? 0;
  }
  return piece.kind === 'weapon' ? (state.weapons[piece.weapon]?.rarity ?? 0) : 0;
}

export function reworked(
  state: GameState,
  recipe: Recipe,
  piece: Piece | null | undefined,
): Piece | null {
  return recipe.hones ? honed(state, piece, recipe.hones) : slotted(state, piece);
}

export function dustWorth(rarity: number, coins: number): readonly number[] {
  const colour = Math.min(HIGHEST_DUST, rarity);
  const count = Math.max(1, Math.floor((coins * DUST_SHARE) / moneyValue({ rarity: colour })));
  return Array.from({ length: colour + 1 }, (_, each) => (each === colour ? count : 0));
}

export function dustCost(state: GameState, piece: Piece): readonly number[] {
  return dustWorth(rarityOf(state, piece), pieceValue(state, piece));
}

export function stationHere(state: GameState, character: string, room: HomeRoom): boolean {
  if (!inVeinHome(state)) {
    return false;
  }
  const anywhere = VEIN_HOME_MAPS.every((id) =>
    (state.maps[id]?.stations ?? []).every((station) => station.room !== room),
  );
  return (
    anywhere ||
    (exploredMap(state)?.stations ?? []).some(
      (station) =>
        station.room === room && exploringBeside(state, character, station.tile, SERVICE_REACH),
    )
  );
}

function withoutDust(
  state: GameState,
  slots: readonly (Piece | null)[],
  needs: readonly number[],
): { readonly slots: (Piece | null)[]; readonly left: number[] } {
  const left = [...needs];
  const kept = slots.map((piece) => {
    if (piece?.kind !== 'gem') {
      return piece;
    }
    const rarity = left.findIndex((count, each) => count > 0 && dustOf(state, each) === piece.gem);
    if (rarity < 0) {
      return piece;
    }
    left[rarity] = (left[rarity] ?? 0) - 1;
    return null;
  });
  return { slots: kept, left };
}

export function paidDust(
  state: GameState,
  character: string,
  needs: readonly number[],
): { readonly bank: (Piece | null)[]; readonly chest: (Piece | null)[] } | null {
  const being = state.characters[character];
  if (!being) {
    return null;
  }
  const fromBank = withoutDust(state, being.bank, needs);
  const fromChest = withoutDust(state, state.chest, fromBank.left);
  return fromChest.left.every((count) => count <= 0)
    ? { bank: fromBank.slots, chest: fromChest.slots }
    : null;
}

export function workOf(state: GameState, room: WorkRoom): Work | undefined {
  return state.home.works?.[room];
}

interface Planned {
  readonly piece: Piece;
  readonly bank: (Piece | null)[];
  readonly chest: (Piece | null)[];
}

function planned(
  state: GameState,
  character: string,
  recipe: Recipe,
  from: number | undefined,
): Planned | WorkProblem {
  const being = state.characters[character];
  if (!being || !mayActFor(state, character) || !stationHere(state, character, recipe.room)) {
    return 'not_here';
  }
  if (homeLevel(state, recipe.room) < recipe.level) {
    return 'level';
  }
  if (workOf(state, recipe.room)) {
    return 'busy';
  }
  const taken = recipe.makes === null ? (from === undefined ? undefined : being.bank[from]) : null;
  const piece =
    recipe.makes === null ? reworked(state, recipe, taken) : newPieceFor(state, recipe.makes);
  if (!piece) {
    return recipe.makes !== null ? 'dust' : recipe.hones ? 'no_gem' : 'no_weapon';
  }
  const left =
    recipe.makes === null && from !== undefined
      ? {
          ...state,
          characters: {
            ...state.characters,
            [being.id]: {
              ...being,
              bank: being.bank.map((each, index) => (index === from ? null : each)),
            },
          },
        }
      : state;
  const paid = paidDust(left, character, dustCost(state, piece));
  return paid ? { piece, ...paid } : 'dust';
}

export function startProblem(
  state: GameState,
  character: string,
  recipe: Recipe,
  from?: number,
): WorkProblem | null {
  const plan = planned(state, character, recipe, from);
  return typeof plan === 'string' ? plan : null;
}

export function collectProblem(
  state: GameState,
  character: string,
  room: WorkRoom,
): WorkProblem | null {
  const work = workOf(state, room);
  const being = state.characters[character];
  if (!work || !being || !mayActFor(state, character) || !stationHere(state, character, room)) {
    return 'not_here';
  }
  if (state.journey.time < work.ready) {
    return 'not_ready';
  }
  return being.bank.includes(null) ? null : 'no_room';
}

function withWork(state: GameState, room: WorkRoom, work: Work | null): GameState {
  const { [room]: _, ...others } = state.home.works ?? {};
  return {
    ...state,
    home: { ...state.home, works: work ? { ...others, [room]: work } : others },
  };
}

export function reduceWorks(state: GameState, action: WorkAction): GameState {
  const being = state.characters[action.character];
  if (!being) {
    return state;
  }
  if (action.type === 'startWork') {
    const recipe = recipeOf(state, action.recipe);
    const plan = recipe ? planned(state, being.id, recipe, action.piece) : 'not_here';
    if (!recipe || typeof plan === 'string') {
      return state;
    }
    const paid = plan;
    const work = {
      recipe: recipe.id,
      by: being.id,
      ready: state.journey.time + recipe.minutes,
      piece: plan.piece,
    };
    return withWork(
      {
        ...state,
        chest: paid.chest,
        characters: { ...state.characters, [being.id]: { ...being, bank: paid.bank } },
      },
      recipe.room,
      work,
    );
  }
  const work = workOf(state, action.room);
  if (!work || collectProblem(state, being.id, action.room) !== null) {
    return state;
  }
  const slot = being.bank.indexOf(null);
  const bank = being.bank.map((piece, index) => (index === slot ? work.piece : piece));
  return withWork(
    { ...state, characters: { ...state.characters, [being.id]: { ...being, bank } } },
    action.room,
    null,
  );
}
