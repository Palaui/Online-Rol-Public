import { homeLevel, withHomeEarned } from '../home/homeLevels.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { inVeinHome } from '../world/vein.ts';

export const MERGE_COPIES: readonly number[] = [2, 3, 4, 5];
export const PORTABLE_DEVICE = 2;
const FORGE_LEVEL_OF: Readonly<Record<number, number>> = { 3: 1, 4: 3, 5: 5 };

export function forgeLevelFor(copies: number): number | null {
  return FORGE_LEVEL_OF[copies] ?? null;
}

function forgeWorks(state: GameState, copies: number): boolean {
  const level = forgeLevelFor(copies);
  return level !== null && inVeinHome(state) && homeLevel(state, 'forge') >= level;
}

export function partyHasDevice(state: GameState, copies?: number): boolean {
  return copies === undefined
    ? MERGE_COPIES.some((each) => partyHasDevice(state, each))
    : state.devices.includes(copies) || forgeWorks(state, copies);
}

export function isDevice(piece: Piece | null | undefined): boolean {
  return piece?.kind === 'device';
}

export function withDevice(state: GameState, copies: number): GameState {
  const level = forgeLevelFor(copies);
  if (level !== null) {
    return withHomeEarned(state, 'forge', level);
  }
  if (!MERGE_COPIES.includes(copies) || state.devices.includes(copies)) {
    return state;
  }
  return { ...state, devices: [...state.devices, copies].sort((a, b) => a - b) };
}

export function withDevicesUnlocked(state: GameState): GameState {
  const held = Object.values(state.characters).some((character) => character.bank.some(isDevice));
  if (!held) {
    return state;
  }
  let next = state;
  const characters = Object.fromEntries(
    Object.entries(state.characters).map(([id, character]) => {
      if (!character.bank.some(isDevice)) {
        return [id, character];
      }
      const bank = character.bank.map((piece) => {
        if (piece?.kind === 'device') {
          next = withDevice(next, piece.copies);
          return null;
        }
        return piece;
      });
      return [id, { ...character, bank }];
    }),
  );
  return { ...next, characters };
}
