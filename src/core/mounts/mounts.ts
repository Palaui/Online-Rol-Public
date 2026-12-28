import { nextId } from '../gems/editing.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { groundOf, isPathGround, type PathGround } from '../world/pathGround.ts';
import type { WorldPath } from '../world/places.ts';
import { inVeinHome } from '../world/vein.ts';

export const MOUNT_ICONS = ['cart', 'wagon', 'mule', 'pony', 'horse', 'destrier'] as const;
export type MountIcon = (typeof MOUNT_ICONS)[number];

export const MOUNT_STRENGTHS = ['bank', 'speed'] as const;
type MountStrength = (typeof MOUNT_STRENGTHS)[number];

export type MountDraft = Omit<Mount, 'id'>;

export type MountAction =
  | { readonly type: 'rideMount'; readonly mount: string }
  | { readonly type: 'mountNewsSeen' }
  | { readonly type: 'saveMount'; readonly mount: MountDraft; readonly id?: string };

export interface MountNews {
  readonly mount: string;
  readonly from: number | null;
  readonly to: number;
}

export interface Mount {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly icon: MountIcon;
  readonly level: number;
  readonly speed: number;
  readonly bank: number;
  readonly grounds: readonly PathGround[];
  readonly strength: MountStrength;
  readonly price: number;
}

interface OwnedMount {
  readonly tier: number;
  readonly bags?: readonly (Piece | null)[];
}

export interface Stable {
  readonly owned: Readonly<Record<string, OwnedMount>>;
  readonly riding: string | null;
}

export const NO_STABLE: Stable = { owned: {}, riding: null };
export const HIGHEST_TIER = 3;
export const HIGHEST_LEVEL = 9;
export const LARGEST_MOUNT_BANK = 20;
const FASTEST_MOUNT = 4;
const STRONG_SPEED_PER_TIER = 0.1;
const SIDE_SPEED_PER_TIER = 0.05;
const STRONG_BANK_PER_TIER = 1;
const TIERS_PER_SIDE_SLOT = 2;
const SPEED_STEP = 100;

export function isMountIcon(value: unknown): value is MountIcon {
  return MOUNT_ICONS.some((icon) => icon === value);
}

export function isMountStrength(value: unknown): value is MountStrength {
  return MOUNT_STRENGTHS.some((strength) => strength === value);
}

export function mountFits(mount: Mount): boolean {
  return (
    mount.name.trim().length > 0 &&
    Number.isInteger(mount.level) &&
    mount.level >= 1 &&
    mount.level <= HIGHEST_LEVEL &&
    mount.speed >= 1 &&
    mount.speed <= FASTEST_MOUNT &&
    Number.isInteger(mount.bank) &&
    mount.bank >= 0 &&
    mount.bank <= LARGEST_MOUNT_BANK &&
    mount.grounds.every(isPathGround) &&
    Number.isInteger(mount.price) &&
    mount.price >= 0
  );
}

function clampedTier(tier: number): number {
  return Math.max(0, Math.min(HIGHEST_TIER, Math.floor(tier)));
}

export function mountSpeed(mount: Mount, tier: number): number {
  const step = clampedTier(tier);
  const added = step * (mount.strength === 'speed' ? STRONG_SPEED_PER_TIER : SIDE_SPEED_PER_TIER);
  return Math.round((mount.speed + added) * SPEED_STEP) / SPEED_STEP;
}

export function mountBank(mount: Mount, tier: number): number {
  const step = clampedTier(tier);
  const added =
    mount.strength === 'bank'
      ? step * STRONG_BANK_PER_TIER
      : Math.floor(step / TIERS_PER_SIDE_SLOT);
  return Math.min(LARGEST_MOUNT_BANK, mount.bank + added);
}

interface Riding {
  readonly mount: Mount;
  readonly tier: number;
}

export function ridingMount(state: GameState): Riding | null {
  const id = state.stable.riding;
  const mount = id === null ? undefined : state.mounts[id];
  const owned = id === null ? undefined : state.stable.owned[id];
  return mount && owned ? { mount, tier: owned.tier } : null;
}

export function travelFactor(state: GameState, path: WorldPath): number {
  const riding = ridingMount(state);
  if (!riding?.mount.grounds.includes(groundOf(state, path))) {
    return 1;
  }
  return mountSpeed(riding.mount, riding.tier);
}

function sized(bags: readonly (Piece | null)[], size: number): (Piece | null)[] {
  return [...bags, ...Array.from({ length: Math.max(0, size - bags.length) }, () => null)];
}

export function withMountOwned(state: GameState, id: string, tier = 0): GameState {
  const mount = state.mounts[id];
  if (!mount) {
    return state;
  }
  const had = state.stable.owned[id];
  if (had && had.tier >= tier) {
    return state;
  }
  const owned = { ...state.stable.owned, [id]: { ...had, tier: clampedTier(tier) } };
  const size = mountBank(mount, tier);
  if (state.stable.riding === id) {
    return {
      ...state,
      stable: { ...state.stable, owned },
      cart: sized(state.cart ?? [], size),
    };
  }
  if (state.stable.riding !== null && had) {
    return { ...state, stable: { ...state.stable, owned } };
  }
  return withRiding({ ...state, stable: { ...state.stable, owned } }, id, true);
}

export function withRiding(state: GameState, id: string, carry: boolean): GameState {
  const mount = state.mounts[id];
  const owned = state.stable.owned[id];
  if (!mount || !owned || state.stable.riding === id) {
    return state;
  }
  const size = mountBank(mount, owned.tier);
  const carried = (state.cart ?? []).filter((piece): piece is Piece => piece !== null);
  const waiting = (owned.bags ?? []).filter((piece): piece is Piece => piece !== null);
  const room = carry ? Math.max(0, size - waiting.length) : 0;
  const moved = carried.slice(0, room);
  const left = state.cart === null ? undefined : carry ? carried.slice(room) : state.cart;
  const was = state.stable.riding;
  const before = was === null ? undefined : state.stable.owned[was];
  return {
    ...state,
    stable: {
      riding: id,
      owned: {
        ...state.stable.owned,
        ...(was !== null && before ? { [was]: left ? { ...before, bags: left } : before } : {}),
        [id]: { tier: owned.tier },
      },
    },
    cart: sized([...waiting, ...moved], size),
  };
}

export function maySwapMounts(state: GameState): boolean {
  return inVeinHome(state) && Object.keys(state.stable.owned).length > 1;
}

export function withMountFound(state: GameState, id: string, tier: number): GameState {
  if (!state.mounts[id]) {
    return state;
  }
  const from = state.stable.owned[id]?.tier ?? null;
  const owned = withMountOwned(state, id, tier);
  return { ...owned, mountNews: { mount: id, from, to: clampedTier(tier) } };
}

function savedMount(state: GameState, draft: MountDraft, id?: string): GameState {
  const mountId = id ?? nextId(state.mounts, 'mount');
  const mount: Mount = { ...draft, id: mountId, name: draft.name.trim() };
  if (
    state.profile !== 'master' ||
    (id !== undefined && !(id in state.mounts)) ||
    !mountFits(mount)
  ) {
    return state;
  }
  return { ...state, mounts: { ...state.mounts, [mountId]: mount } };
}

export function reduceMounts(state: GameState, action: MountAction): GameState {
  if (action.type === 'saveMount') {
    return savedMount(state, action.mount, action.id);
  }
  if (action.type === 'mountNewsSeen') {
    return state.mountNews ? { ...state, mountNews: null } : state;
  }
  return maySwapMounts(state) ? withRiding(state, action.mount, false) : state;
}
