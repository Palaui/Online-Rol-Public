import { whole } from '../dice/dice.ts';
import { GEM_TYPES, type GemType, HIGHEST_RARITY, LOWEST_RARITY } from '../gems/gems.ts';
import type { NewPiece } from '../state/actions.ts';
import type { GameState } from '../state/gameState.ts';

export const DIE_SIDES = 20;
export const MOST_REWARD_COUNT = 9;

export type LootReward =
  | { readonly kind: 'gem'; readonly gem: string; readonly count: number }
  | {
      readonly kind: 'randomGem';
      readonly types: readonly GemType[];
      readonly rarities: readonly number[];
      readonly count: number;
    }
  | { readonly kind: 'weapon'; readonly weapon: string; readonly count: number }
  | { readonly kind: 'randomWeapon'; readonly rarities: readonly number[]; readonly count: number };

export interface LootRow {
  readonly from: number;
  readonly to: number;
  readonly rewards: readonly LootReward[];
}

export type LootTable = readonly LootRow[];

type LootProblem =
  | 'range_out_of_range'
  | 'ranges_overlap'
  | 'count_out_of_range'
  | 'unknown_piece'
  | 'filter_out_of_range';

function rewardProblems(state: GameState, reward: LootReward): LootProblem[] {
  const problems: LootProblem[] = whole(reward.count, 1, MOST_REWARD_COUNT)
    ? []
    : ['count_out_of_range'];
  const raritiesFit = (rarities: readonly number[]) =>
    rarities.every((rarity) => whole(rarity, LOWEST_RARITY, HIGHEST_RARITY));
  switch (reward.kind) {
    case 'gem':
      return reward.gem in state.gems ? problems : [...problems, 'unknown_piece'];
    case 'weapon':
      return reward.weapon in state.weapons ? problems : [...problems, 'unknown_piece'];
    case 'randomGem':
      return raritiesFit(reward.rarities) && reward.types.every((type) => GEM_TYPES.includes(type))
        ? problems
        : [...problems, 'filter_out_of_range'];
    case 'randomWeapon':
      return raritiesFit(reward.rarities) ? problems : [...problems, 'filter_out_of_range'];
  }
}

export function lootProblems(state: GameState, table: LootTable): LootProblem[] {
  const problems = new Set<LootProblem>();
  const sorted = [...table].sort((a, b) => a.from - b.from);
  sorted.forEach((row, index) => {
    if (!whole(row.from, 1, DIE_SIDES) || !whole(row.to, row.from, DIE_SIDES)) {
      problems.add('range_out_of_range');
    }
    const next = sorted[index + 1];
    if (next && next.from <= row.to) {
      problems.add('ranges_overlap');
    }
    for (const reward of row.rewards) {
      for (const problem of rewardProblems(state, reward)) {
        problems.add(problem);
      }
    }
  });
  return [...problems];
}

export function rowFor(table: LootTable, roll: number): LootRow | undefined {
  return table.find((row) => roll >= row.from && roll <= row.to);
}

export function rollDie(random: () => number): number {
  return Math.min(DIE_SIDES, Math.floor(random() * DIE_SIDES) + 1);
}

function pick<T>(items: readonly T[], random: () => number): T | undefined {
  return items[Math.floor(random() * items.length)];
}

function fits(rarities: readonly number[], rarity: number): boolean {
  return rarities.length === 0 || rarities.includes(rarity);
}

function drawReward(state: GameState, reward: LootReward, random: () => number): NewPiece | null {
  switch (reward.kind) {
    case 'gem':
      return reward.gem in state.gems ? { kind: 'gem', gem: reward.gem } : null;
    case 'weapon':
      return reward.weapon in state.weapons ? { kind: 'weapon', weapon: reward.weapon } : null;
    case 'randomGem': {
      const gem = pick(
        Object.values(state.gems).filter(
          (each) =>
            each.randomLoot !== false &&
            (reward.types.length === 0 || reward.types.includes(each.type)) &&
            fits(reward.rarities, each.rarity),
        ),
        random,
      );
      return gem ? { kind: 'gem', gem: gem.id } : null;
    }
    case 'randomWeapon': {
      const weapon = pick(
        Object.values(state.weapons).filter(
          (each) => each.randomLoot !== false && fits(reward.rarities, each.rarity),
        ),
        random,
      );
      return weapon ? { kind: 'weapon', weapon: weapon.id } : null;
    }
  }
}

export function drawLoot(
  state: GameState,
  table: LootTable,
  roll: number,
  random: () => number,
): NewPiece[] {
  const rewards = rowFor(table, roll)?.rewards ?? [];
  return rewards.flatMap((reward) =>
    Array.from({ length: reward.count }, () => drawReward(state, reward, random)).filter(
      (piece): piece is NewPiece => piece !== null,
    ),
  );
}

export function withoutPiece(table: LootTable, kind: 'gem' | 'weapon', id: string): LootTable {
  return table.map((row) => ({
    ...row,
    rewards: row.rewards.filter((reward) =>
      kind === 'gem'
        ? !(reward.kind === 'gem' && reward.gem === id)
        : !(reward.kind === 'weapon' && reward.weapon === id),
    ),
  }));
}
