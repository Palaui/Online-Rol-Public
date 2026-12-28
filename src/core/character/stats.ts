import { isHungry, mealBonus } from '../food/hunger.ts';
import {
  givesStride,
  LOWEST_RARITY,
  STATS,
  STRIDES,
  type Stat,
  type StatBonus,
  type Stride,
} from '../gems/gems.ts';
import { honedBonus, honedStride } from '../gems/honing.ts';
import { RESTED_BONUS } from '../home/roomStyles.ts';
import type { Character, GameState, GemPiece } from '../state/gameState.ts';

interface StatValue {
  readonly value: number;
  readonly rarity: number;
}

export type CharacterStats = Readonly<Record<Stat, StatValue>>;

function activeGems(character: Character): GemPiece[] {
  const fromWeapons = character.weapons.flatMap((weapon) => weapon?.gems ?? []);
  return [character.core, ...character.passives, ...fromWeapons].filter(
    (piece): piece is GemPiece => piece !== null,
  );
}

function countsAlways(state: GameState, piece: GemPiece): boolean {
  return state.gems[piece.gem]?.type !== 'skill';
}

export function strideOf(state: GameState, character: Character): Stride {
  return activeGems(character).reduce<Stride>((best, piece) => {
    const gem = state.gems[piece.gem];
    const own = gem && givesStride(gem.type) ? [gem.stride, honedStride(piece)] : [];
    return own.reduce(
      (most, stride) => (STRIDES.indexOf(stride) > STRIDES.indexOf(most) ? stride : most),
      best,
    );
  }, 'walking');
}

interface Remembered {
  readonly gems: GameState['gems'];
  readonly fed: string;
  readonly stats: CharacterStats;
}

const remembered = new WeakMap<Character, Remembered>();

function fedKey(state: GameState): string {
  return isHungry(state) ? 'hungry' : (state.meal?.gem ?? '');
}

export function characterStats(state: GameState, character: Character): CharacterStats {
  const kept = remembered.get(character);
  const fed = fedKey(state);
  if (kept && kept.gems === state.gems && kept.fed === fed) {
    return kept.stats;
  }
  const stats = workOutStats(state, character);
  remembered.set(character, { gems: state.gems, fed, stats });
  return stats;
}

function adjustOf(character: Character): StatBonus {
  return 'adjust' in character ? (character.adjust as StatBonus) : {};
}

export function baseStats(state: GameState, character: Character): CharacterStats {
  return workOutStats(state, character, {});
}

function workOutStats(
  state: GameState,
  character: Character,
  adjust: StatBonus = adjustOf(character),
): CharacterStats {
  const gems = activeGems(character)
    .filter((piece) => countsAlways(state, piece))
    .flatMap((piece) => {
      const gem = state.gems[piece.gem];
      return gem ? [{ gem, piece }] : [];
    });
  const meal = mealBonus(state);
  const entries = STATS.map((stat): [Stat, StatValue] => {
    let value = 0;
    let rarity = LOWEST_RARITY;
    for (const { gem, piece } of gems) {
      const bonus = (gem.bonus[stat] ?? 0) + honedBonus(piece, stat);
      value += bonus;
      if (bonus > 0) {
        rarity = Math.max(rarity, gem.rarity);
      }
    }
    const rested = character.rested === stat ? RESTED_BONUS : 0;
    const fed = character.id in state.characters ? (meal[stat] ?? 0) : 0;
    return [stat, { value: value + rested + fed + (adjust[stat] ?? 0), rarity }];
  });
  return Object.fromEntries(entries) as Record<Stat, StatValue>;
}
