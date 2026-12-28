import { text } from '../content/text/texts.ts';
import type { GemType } from '../core/gems/gems.ts';
import type { LootReward, LootRow } from '../core/loot/loot.ts';
import type { GameState } from '../core/state/gameState.ts';
import { typeLabel } from './piecePresenter.ts';

function filterText(types: readonly GemType[], rarities: readonly number[]): string {
  const typePart = types.length === 0 ? text('filter_any') : types.map(typeLabel).join(', ');
  const rarityPart =
    rarities.length === 0
      ? text('filter_any')
      : text('filter_rarity', { value: [...rarities].sort((a, b) => a - b).join(', ') });
  return `${typePart} · ${rarityPart}`;
}

export function rewardText(state: GameState, reward: LootReward): string {
  switch (reward.kind) {
    case 'gem':
      return text('reward_given', {
        count: reward.count,
        name: state.gems[reward.gem]?.name ?? '?',
      });
    case 'weapon':
      return text('reward_given', {
        count: reward.count,
        name: state.weapons[reward.weapon]?.name ?? '?',
      });
    case 'randomGem':
      return text('reward_random_gem', {
        count: reward.count,
        filter: filterText(reward.types, reward.rarities),
      });
    case 'randomWeapon':
      return text('reward_random_weapon', {
        count: reward.count,
        filter:
          reward.rarities.length === 0
            ? text('filter_any')
            : text('filter_rarity', {
                value: [...reward.rarities].sort((a, b) => a - b).join(', '),
              }),
      });
  }
}

export function rangeText(row: LootRow): string {
  return row.from === row.to
    ? text('loot_single', { from: row.from })
    : text('loot_range', { from: row.from, to: row.to });
}

export function rowText(state: GameState, row: LootRow): string {
  const rewards =
    row.rewards.length === 0
      ? text('loot_nothing')
      : row.rewards.map((reward) => rewardText(state, reward)).join(' + ');
  return `${rangeText(row)} · ${rewards}`;
}
