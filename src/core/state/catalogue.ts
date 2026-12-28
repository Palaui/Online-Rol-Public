import { gemCopies, weaponCopies } from '../gems/copies.ts';
import {
  type GemDraft,
  gemProblems,
  nextId,
  type WeaponDraft,
  weaponProblems,
  withWeaponSlots,
} from '../gems/editing.ts';
import { refilled } from '../gems/merging.ts';
import { withoutPiece } from '../loot/loot.ts';
import type { GameState } from './gameState.ts';

function withoutLootOf(state: GameState, kind: 'gem' | 'weapon', id: string): GameState {
  const monsters = Object.fromEntries(
    Object.entries(state.monsters).map(([key, monster]) => [
      key,
      { ...monster, loot: withoutPiece(monster.loot, kind, id) },
    ]),
  );
  return { ...state, monsters };
}

function withoutKey<T>(items: Readonly<Record<string, T>>, id: string): Record<string, T> {
  const { [id]: _, ...rest } = items;
  return rest;
}

export function deleteGem(state: GameState, id: string): GameState {
  if (state.profile !== 'master' || !(id in state.gems) || gemCopies(state, id) > 0) {
    return state;
  }
  const gems = Object.fromEntries(
    Object.entries(withoutKey(state.gems, id)).map(([key, gem]) => [
      key,
      gem.evolutions.some((row) => row.gem === id)
        ? { ...gem, evolutions: refilled(gem.evolutions.filter((row) => row.gem !== id)) }
        : gem,
    ]),
  );
  const weapons = Object.fromEntries(
    Object.entries(state.weapons).map(([key, weapon]) => [
      key,
      weapon.gems.includes(id)
        ? { ...weapon, gems: weapon.gems.filter((gem) => gem !== id) }
        : weapon,
    ]),
  );
  return withoutLootOf({ ...state, gems, weapons }, 'gem', id);
}

export function deleteWeapon(state: GameState, id: string): GameState {
  if (state.profile !== 'master' || !(id in state.weapons) || weaponCopies(state, id) > 0) {
    return state;
  }
  const weapons = Object.fromEntries(
    Object.entries(withoutKey(state.weapons, id)).map(([key, weapon]) => [
      key,
      weapon.evolutions.some((row) => row.weapon === id)
        ? {
            ...weapon,
            evolutions: refilled(weapon.evolutions.filter((row) => row.weapon !== id)),
          }
        : weapon,
    ]),
  );
  return withoutLootOf({ ...state, weapons }, 'weapon', id);
}

export function saveGem(state: GameState, draft: GemDraft, id?: string): GameState {
  if (state.profile !== 'master' || gemProblems(state, draft, id).length > 0) {
    return state;
  }
  const gemId = id ?? nextId(state.gems, 'gem');
  const gem = { ...draft, id: gemId, name: draft.name.trim() };
  return { ...state, gems: { ...state.gems, [gemId]: gem } };
}

export function saveWeapon(state: GameState, draft: WeaponDraft, id?: string): GameState {
  if (state.profile !== 'master' || weaponProblems(state, draft, id).length > 0) {
    return state;
  }
  const weaponId = id ?? nextId(state.weapons, 'weapon');
  const weapon = { ...draft, id: weaponId, name: draft.name.trim() };
  const saved = { ...state, weapons: { ...state.weapons, [weaponId]: weapon } };
  return withWeaponSlots(saved, weaponId, weapon.gemSlots);
}
