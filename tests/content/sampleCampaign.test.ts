import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { gemProblems, weaponProblems } from '../../src/core/gems/editing.ts';
import { moneyValue } from '../../src/core/gems/gems.ts';
import { suggestedRarity } from '../../src/core/gems/power.ts';
import { lootProblems } from '../../src/core/loot/loot.ts';
import { canWalk, terrainAt } from '../../src/core/map/battleMap.ts';
import { vendorFits } from '../../src/core/shops/shops.ts';

describe('sample campaign skills (Mechanics 5.8)', () => {
  it('have the rarity their power suggests', () => {
    for (const gem of Object.values(sampleCampaign().gems)) {
      const suggested = suggestedRarity(gem);
      if (suggested !== null && !gem.bound) {
        expect([gem.name, gem.rarity]).toEqual([gem.name, suggested]);
      }
    }
  });
});

describe('sample campaign gems (Content 2.0)', () => {
  it('could all be saved from the gem editor as they are', () => {
    const state = sampleCampaign();
    for (const { id, ...gem } of Object.values(state.gems)) {
      expect([gem.name, gemProblems(state, gem, id)]).toEqual([gem.name, []]);
    }
  });

  it('give a family to every gem and keep every family in use', () => {
    const state = sampleCampaign();
    const gems = Object.values(state.gems);
    expect(gems.every((gem) => gem.family !== null && gem.family in state.gemFamilies)).toBe(true);
    for (const family of Object.keys(state.gemFamilies)) {
      expect([family, gems.some((gem) => gem.family === family)]).toEqual([family, true]);
    }
  });

  it('start mostly white and only climb by merging', () => {
    const state = sampleCampaign();
    const lucky = new Set(
      Object.values(state.gems).flatMap((gem) =>
        gem.evolutions.filter((row) => row.from > 1).map((row) => row.gem),
      ),
    );
    for (const gem of Object.values(state.gems)) {
      for (const row of gem.evolutions) {
        if (lucky.has(gem.id)) {
          lucky.add(row.gem);
        }
      }
    }
    const gems = Object.values(state.gems).filter(
      (gem) => !lucky.has(gem.id) && gem.randomLoot !== false,
    );
    const white = gems.filter((gem) => gem.rarity === 0).length;
    for (let rarity = 1; rarity <= 6; rarity += 1) {
      expect(gems.filter((gem) => gem.rarity === rarity).length).toBeLessThan(white);
    }
    for (const gem of gems) {
      for (const evolution of gem.evolutions) {
        const next = state.gems[evolution.gem];
        expect([gem.name, (next?.rarity ?? 0) > gem.rarity]).toEqual([gem.name, true]);
      }
    }
  });
});

describe('sample campaign weapons (Content 2.1)', () => {
  it('are all valid', () => {
    const state = sampleCampaign();
    for (const [id, weapon] of Object.entries(state.weapons)) {
      expect([weapon.name, weaponProblems(state, weapon, id)]).toEqual([weapon.name, []]);
    }
  });

  it('climb one rarity per merge, with a better tier on 17–20 only up to blue', () => {
    const state = sampleCampaign();
    const lines = Object.values(state.weapons).filter((weapon) => weapon.evolutions.length > 0);
    const ofFamilies = (weapon: (typeof lines)[number]) =>
      weapon.gems.some((gem) => state.gems[gem]?.bound);
    expect(lines.filter((weapon) => weapon.rarity === 2 && !ofFamilies(weapon))).toHaveLength(14);
    for (const weapon of lines) {
      const rows = weapon.evolutions.map((row) => ({
        from: row.from,
        to: row.to,
        into: state.weapons[row.weapon],
      }));
      const [basic, ...lucky] = rows;
      expect(basic?.into?.rarity).toBe(weapon.rarity + 1);
      expect(basic?.into?.name).toBe(weapon.name);
      if (lucky.length > 0) {
        expect(weapon.rarity).toBeLessThan(2);
        expect([basic?.from, basic?.to, lucky[0]?.from, lucky.at(-1)?.to]).toEqual([1, 16, 17, 20]);
        for (const row of lucky) {
          expect(row.into?.rarity).toBe(weapon.rarity + 1);
          expect(row.into?.name.startsWith(weapon.name)).toBe(true);
          expect(row.into?.name).not.toBe(weapon.name);
        }
      } else {
        expect([basic?.from, basic?.to]).toEqual([1, 20]);
      }
    }
  });
});

describe('sample campaign tiers (Content 3.3)', () => {
  const BASIC = [
    'Vitalitat',
    'Protecció',
    'Rapidesa',
    'Percepció',
    'Reflexos',
    'Precisió',
    'Força',
    'Tall',
    'Perforació',
  ];

  it('has every basic gem from white to purple, each tier 1 better than its tier 0', () => {
    const state = sampleCampaign();
    const gems = Object.values(state.gems);
    for (const name of BASIC) {
      const plain = gems.filter((gem) => gem.name === name);
      expect([name, plain.map((gem) => gem.rarity).sort()]).toEqual([name, [0, 1, 2, 3]]);
      const better = gems.filter(
        (gem) => gem.name.startsWith(`${name} `) && gem.family === plain[0]?.family,
      );
      expect(better.length).toBeGreaterThan(0);
      for (const gem of better) {
        const base = plain.find((each) => each.rarity === gem.rarity);
        const sum = (bonus: object) =>
          Object.values(bonus).reduce((all: number, value: number) => all + value, 0);
        expect([gem.name, sum(gem.bonus) > sum(base?.bonus ?? {})]).toEqual([gem.name, true]);
      }
    }
  });

  it('keeps one stat in tier 0 up to blue, and speed at 3 at most', () => {
    const state = sampleCampaign();
    for (const gem of Object.values(state.gems)) {
      if (BASIC.includes(gem.name) && gem.rarity <= 2) {
        expect([gem.name, gem.rarity, Object.keys(gem.bonus).length]).toEqual([
          gem.name,
          gem.rarity,
          1,
        ]);
      }
      if (gem.type === 'playerPassive' || gem.type === 'weaponPassive') {
        expect([gem.name, (gem.bonus.movement ?? 0) <= 3]).toEqual([gem.name, true]);
      }
    }
  });

  it('keeps the pieces made only to test with out of random loot', () => {
    const state = sampleCampaign();
    const family = (piece: { readonly bound?: true; readonly gems?: readonly string[] }) =>
      piece.bound === true || (piece.gems ?? []).some((gem) => state.gems[gem]?.bound);
    const kept = [...Object.values(state.gems), ...Object.values(state.weapons)].filter(
      (piece) => piece.randomLoot === false && !family(piece),
    );
    expect(kept).toHaveLength(111);
    expect(state.weapons.weapon_bright_sword?.randomLoot).toBe(false);
    expect(state.gems.gem_passive_lightning_feet?.bonus).toEqual({ movement: 3, perception: 2 });
  });
});

describe('sample campaign coins (Mechanics 4.4)', () => {
  it('climb one rarity for every two, from white to teal', () => {
    const state = sampleCampaign();
    const coins = Object.values(state.gems)
      .filter((gem) => gem.type === 'money')
      .sort((a, b) => a.rarity - b.rarity);
    expect(coins.map((coin) => [coin.rarity, moneyValue(coin)])).toEqual([
      [0, 1],
      [1, 2],
      [2, 4],
      [3, 12],
      [4, 36],
      [5, 144],
      [6, 720],
    ]);
    coins.forEach((coin, index) => {
      expect(coin.evolutions.map((row) => row.gem)).toEqual(
        coins[index + 1] ? [coins[index + 1]?.id] : [],
      );
    });
  });
});

describe('sample campaign bestiary (Content 1.2)', () => {
  it('builds every monster from gems that exist, with a valid loot table and a family', () => {
    const state = sampleCampaign();
    for (const monster of Object.values(state.monsters)) {
      const core = monster.core && state.gems[monster.core.gem];
      const skills = monster.skills.map((piece) => piece && state.gems[piece.gem]?.type);
      expect([monster.name, core?.type, skills.every((type) => type === 'skill')]).toEqual([
        monster.name,
        'core',
        true,
      ]);
      expect([monster.name, lootProblems(state, monster.loot)]).toEqual([monster.name, []]);
      expect(monster.family !== null && monster.family in state.monsterFamilies).toBe(true);
    }
  });

  it('drops coins of each monster’s own rarity', () => {
    for (const monster of Object.values(sampleCampaign().monsters)) {
      const coins = monster.loot.flatMap((row) =>
        row.rewards.flatMap((reward) =>
          reward.kind === 'randomGem' && reward.types.includes('money') ? [reward.rarities] : [],
        ),
      );
      for (const rarities of coins) {
        expect([monster.name, rarities]).toEqual([monster.name, [monster.rarity]]);
      }
    }
  });
});

describe('sample campaign shops (Content 3.2)', () => {
  it('sells the device of 2 cheap at the market, so nobody starts with one', () => {
    const state = sampleCampaign();
    const pieces = Object.values(state.characters).flatMap((each) => each.bank);
    expect(pieces.some((piece) => piece?.kind === 'device')).toBe(false);
    const smith = state.maps.map_riudarenes_market?.vendors.find((each) => each.name === 'Ferrer');
    expect(smith?.stock[0]).toEqual({ piece: { kind: 'device', copies: 2 }, price: 4, left: 3 });
  });

  it('keeps every vendor on a free tile with a stock that could be saved', () => {
    const state = sampleCampaign();
    for (const map of Object.values(state.maps)) {
      for (const vendor of map.vendors) {
        expect([
          vendor.name,
          canWalk(terrainAt(map, vendor.tile)),
          vendorFits(state, vendor),
        ]).toEqual([vendor.name, true, true]);
      }
    }
    expect(state.places.place_hunter_hut?.maps).toEqual(['map_hunter_hut']);
  });
});

describe('weapons that come with a slot to fill (answer 517 A)', () => {
  it('leave one slot free on every weapon from green that is not unique', () => {
    const state = sampleCampaign();
    for (const weapon of Object.values(state.weapons)) {
      if (weapon.rarity >= 1 && weapon.randomLoot !== false) {
        expect([weapon.id, weapon.gems.length < weapon.gemSlots]).toEqual([weapon.id, true]);
      }
    }
  });
});
