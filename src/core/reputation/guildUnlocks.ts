import type { Quest } from '../quests/quests.ts';
import type { StockItem } from '../shops/shops.ts';
import type { GameState } from '../state/gameState.ts';

interface GuildUnlocks {
  readonly quests: readonly Quest[];
  readonly goods: readonly StockItem[];
}

export function guildUnlocks(state: GameState, rank: number): GuildUnlocks {
  return {
    quests: Object.values(state.quests)
      .filter((quest) => quest.guild === rank && state.questLog[quest.id] === undefined)
      .sort((a, b) => a.name.localeCompare(b.name, 'ca')),
    goods: Object.values(state.maps).flatMap((map) =>
      map.vendors.flatMap((vendor) => vendor.stock.filter((item) => item.rank === rank)),
    ),
  };
}
