import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

describe('the monsters’ loot (Content 3.2)', () => {
  it('never rolls a random piece of a rarity that nothing in random loot has', () => {
    const state = sampleCampaign();
    const gems = Object.values(state.gems).filter((gem) => gem.randomLoot !== false);
    const weapons = Object.values(state.weapons).filter((weapon) => weapon.randomLoot !== false);
    const empty = Object.values(state.monsters).flatMap((monster) =>
      monster.loot.flatMap((row) =>
        row.rewards.flatMap((reward) => {
          const fits = (rarity: number) =>
            reward.kind === 'randomGem'
              ? gems.some(
                  (gem) =>
                    gem.rarity === rarity &&
                    (reward.types.length === 0 || reward.types.includes(gem.type)),
                )
              : weapons.some((weapon) => weapon.rarity === rarity);
          const random = reward.kind === 'randomGem' || reward.kind === 'randomWeapon';
          return random && reward.rarities.length > 0 && !reward.rarities.some(fits)
            ? [`${monster.id} ${row.from}-${row.to}`]
            : [];
        }),
      ),
    );
    expect(empty).toEqual([]);
  });
});
