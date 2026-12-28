import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { isPortrait, startingFace } from '../../src/core/character/portrait.ts';
import { restocked } from '../../src/core/shops/travellingStock.ts';
import { isStop } from '../../src/core/world/places.ts';
import { fittingRoadMaps, roadKind } from '../../src/core/world/roadEncounters.ts';
import { MINUTES_PER_HOUR } from '../../src/core/world/travelTime.ts';

const state = sampleCampaign();

describe('rewards met on the roads (Content, answers 425 and 431)', () => {
  it('give the wolf hood for the first grey wolves and wolf eyes for the moon wolf', () => {
    expect(state.looks.look_face_wolf_hood?.reward).toEqual({
      kind: 'monster',
      id: 'monster_grey_wolf',
    });
    expect(state.looks.look_face_wolf_eyes?.reward).toEqual({
      kind: 'monster',
      id: 'monster_alpha_wolf_purple',
    });
  });

  it('are parts a face can wear', () => {
    expect(isPortrait({ ...startingFace('Nil'), headwear: 'wolfHood', mark: 'wolfEyes' })).toBe(
      true,
    );
  });
});

describe('meetings on the roads (Content, answers 421 to 431)', () => {
  const wild = Object.values(state.paths).find((path) => roadKind(state, path) === 'wild');
  const at = (hour: number) => ({
    ...state,
    journey: { ...state.journey, time: hour * MINUTES_PER_HOUR },
  });
  const met = (hour: number) =>
    fittingRoadMaps(at(hour), wild ?? null)
      .map((map) => map.id)
      .filter((id) => id.startsWith('map_road_'));

  it('meet wolves and a trail by day, bats and the moon wolf by night', () => {
    expect(met(12)).toEqual([
      'map_road_wolves',
      'map_road_bandits',
      'map_road_trail_rare',
      'map_road_wild_horse',
      'map_road_merchant',
      'map_road_trail',
    ]);
    expect(met(23)).toEqual([
      'map_road_bats',
      'map_road_peddler',
      'map_road_moon_wolf',
      'map_road_fog_light',
    ]);
  });

  it('hide a blue dust at the end of one trail in four', () => {
    const trail = state.maps.map_road_trail;
    const rare = state.maps.map_road_trail_rare;
    expect(trail?.road?.weight).toBe(3);
    expect(rare?.road?.weight).toBe(1);
    expect(rare?.secrets.find((secret) => secret.kind === 'chest')?.contents).toContainEqual({
      kind: 'gem',
      gem: 'gem_dust_blue',
    });
  });

  it('let the night bats leave the bat ear on a 20, never as random loot', () => {
    const top = state.monsters.monster_night_bat?.loot.find((row) => row.from === 20);
    expect(top?.rewards).toEqual([{ kind: 'gem', gem: 'gem_passive_bat_ear', count: 1 }]);
    expect(state.gems.gem_passive_bat_ear?.randomLoot).toBe(false);
    expect(state.gems.gem_passive_bat_ear?.bonus).toEqual({ perception: 2, initiative: 1 });
  });

  it('bring the grey wolves and the purple moon wolf whose looks they give', () => {
    const templates = (id: string) => state.maps[id]?.foes.map((foe) => foe.template);
    expect(templates('map_road_wolves')).toEqual(Array(2).fill('monster_grey_wolf'));
    expect(templates('map_road_moon_wolf')).toContain('monster_alpha_wolf_purple');
    expect(state.monsters.monster_alpha_wolf_purple?.rarity).toBe(3);
  });
});

describe('the travelling merchant (Content 7, answers 427 and 514 A)', () => {
  const merchant = state.maps.map_road_merchant?.vendors[0];
  const at = (minutes: number) => ({ ...state, journey: { ...state.journey, time: minutes } });

  it('always sells the merchant hat, two pieces of the day and a rumour of an unknown place', () => {
    if (!merchant) {
      throw new Error('no merchant');
    }
    const stock = restocked(at(600), merchant, 'map_road_merchant').stock;
    expect(stock[0]?.piece).toEqual({ kind: 'look', look: 'look_face_merchant_hat' });
    const pieces = stock.filter(
      (item) => item.piece.kind === 'gem' && item.piece.gem !== 'gem_food_ration',
    );
    expect(pieces).toHaveLength(2);
    expect(stock).toContainEqual({
      left: 4,
      piece: { kind: 'gem', gem: 'gem_food_ration' },
      price: 1,
    });
    const rumour = stock.find((item) => item.piece.kind === 'rumour');
    expect(rumour?.piece.kind === 'rumour' && state.places[rumour.piece.id]?.discovered).toBe(
      false,
    );
  });

  it('brings other pieces at another meeting, never keeping the last ones', () => {
    if (!merchant) {
      throw new Error('no merchant');
    }
    const gems = (minutes: number, from = merchant) =>
      restocked(at(minutes), from, 'map_road_merchant')
        .stock.flatMap((item) => (item.piece.kind === 'gem' ? [item.piece.gem] : []))
        .join();
    const days = Array.from({ length: 12 }, (_, day) => gems(600 + day * 1440));
    expect(new Set(days).size).toBeGreaterThan(3);
    const first = restocked(at(600), merchant, 'map_road_merchant');
    expect(restocked(at(2040), first, 'map_road_merchant').stock).toHaveLength(5);
  });
});

describe('the wild horse (answer 673 A)', () => {
  it('is met rarely on wild roads by day, and gives a better horse than the stable’s once tired out', () => {
    const map = state.maps.map_road_wild_horse;
    expect(map?.road).toEqual({ restDays: 14, roads: 'wild', weight: 1, when: 'day' });
    expect(map?.foes.map((foe) => foe.template)).toEqual(['monster_wild_horse']);
    const horse = state.monsters.monster_wild_horse;
    expect(horse?.tames).toEqual({ mount: 'mount_valley_horse', tier: 1 });
    expect(horse?.vanishes).toBe(3);
  });
});

describe('the night peddler of odd pieces (answer 653 A)', () => {
  const peddler = state.maps.map_road_peddler?.vendors[0];
  const odd = Object.values(state.gems)
    .filter((gem) => gem.family === 'family_gem_oddities')
    .map((gem) => gem.id);

  it('only comes at night and sells two of the six odd pieces each time', () => {
    if (!peddler) {
      throw new Error('no peddler');
    }
    expect(state.maps.map_road_peddler?.road?.when).toBe('night');
    expect(odd).toHaveLength(6);
    expect(
      peddler.pool?.items.map((item) => item.piece.kind === 'gem' && item.piece.gem).sort(),
    ).toEqual([...odd].sort());
    const stock = restocked(
      { ...state, journey: { ...state.journey, time: 1380 } },
      peddler,
      'map_road_peddler',
    ).stock;
    const gems = stock.flatMap((item) => (item.piece.kind === 'gem' ? [item.piece.gem] : []));
    expect(gems).toHaveLength(2);
    expect(gems.every((gem) => odd.includes(gem))).toBe(true);
  });

  it('and gives one of each as a first win of the arena challenges 2 to 7', () => {
    const keeper = state.maps.map_riudarenes_arena?.people.find((person) => person.challenges);
    const prizes = (keeper?.challenges ?? []).flatMap((challenge) =>
      challenge.rewards.flatMap((piece) =>
        piece.kind === 'gem' && odd.includes(piece.gem) ? [[challenge.id, piece.gem]] : [],
      ),
    );
    expect(prizes.map(([id]) => id)).toEqual([
      'arena_2',
      'arena_3',
      'arena_4',
      'arena_5',
      'arena_6',
      'arena_7',
    ]);
    expect(new Set(prizes.map(([, gem]) => gem)).size).toBe(6);
  });
});

describe('the bandits of the pass and their hideout (answers 426 and 512 A)', () => {
  it('let the bandit of the pass carry the map to the hideout, which has a map of its own', () => {
    expect(state.monsters.monster_pass_bandit?.reveals).toEqual(['place_bandit_hideout']);
    expect(state.maps.map_road_bandits?.foes.map((foe) => foe.template)).toContain(
      'monster_pass_bandit',
    );
    const hideout = state.places.place_bandit_hideout;
    expect(hideout?.maps).toEqual(['map_bandit_hideout']);
    expect(hideout && isStop(hideout)).toBe(false);
    expect(state.maps.map_bandit_hideout?.foes.map((foe) => foe.template)).toContain(
      'monster_bandit_chief',
    );
  });
});

describe('the fog light (answers 432 and 515 A)', () => {
  it('fades after two turns and, caught, always leaves the fog gem', () => {
    const light = state.monsters.monster_fog_light;
    expect(light?.vanishes).toBe(2);
    expect(light?.loot).toEqual([
      { from: 1, to: 20, rewards: [{ kind: 'gem', gem: 'gem_passive_fog_gem', count: 1 }] },
    ]);
    const gem = state.gems.gem_passive_fog_gem;
    expect([gem?.rarity, gem?.bonus, gem?.stride, gem?.randomLoot]).toEqual([
      2,
      { movement: 2 },
      'sureFooted',
      false,
    ]);
  });
});

describe('the road maps in the master’s list', () => {
  it('each have a name of their own', () => {
    const names = Object.values(state.maps)
      .filter((map) => map.road)
      .map((map) => map.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('the bandit’s knife and the moon fang (answers 426, 431, 513 A)', () => {
  it('give the knife on a 20 from the bandit of the pass, a green dagger that strikes unseen', () => {
    const top = state.monsters.monster_pass_bandit?.loot.find((row) => row.from === 20);
    expect(top?.rewards).toEqual([{ kind: 'weapon', weapon: 'weapon_bandit_knife', count: 1 }]);
    const knife = state.weapons.weapon_bandit_knife;
    expect([knife?.rarity, knife?.icon, knife?.gems, knife?.gemSlots]).toEqual([
      1,
      'dagger',
      ['gem_weapon_backstab'],
      2,
    ]);
    expect(state.gems.gem_weapon_backstab?.trait).toBe('stealth');
  });

  it('always give the moon fang, a blue weapon passive, for the moon wolf', () => {
    const rows = state.monsters.monster_alpha_wolf_purple?.loot ?? [];
    expect(
      rows.every((row) =>
        row.rewards.some((each) => each.kind === 'gem' && each.gem === 'gem_weapon_moon_fang'),
      ),
    ).toBe(true);
    const fang = state.gems.gem_weapon_moon_fang;
    expect([fang?.type, fang?.rarity, fang?.bonus]).toEqual([
      'weaponPassive',
      2,
      { damage: 2, initiative: 2 },
    ]);
  });
});
