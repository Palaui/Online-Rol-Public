import { PLAIN_SKILL, SKILL_AREAS, type SkillArea } from '../gems/gems.ts';
import { FIRST_MORNING, MINUTES_PER_DAY } from '../world/travelTime.ts';
import { emptyWorld } from '../world/worldMap.ts';
import { isRecord } from './saveCheckers.ts';
import {
  LINE_SIZE_BEFORE,
  OLD_WORLD_HEIGHT,
  OLD_WORLD_NAME,
  OLD_WORLD_WIDTH,
  type Upgrade,
  WEAPON_GEM_TYPES,
} from './saveUpgradeHelpers.ts';

export const EARLY_UPGRADES: Readonly<Record<number, Upgrade>> = {
  1: (state) => ({
    ...state,
    selected: isRecord(state.characters) ? Object.keys(state.characters)[0] : undefined,
  }),
  2: (state) => ({
    ...state,
    gems: isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => [
            id,
            isRecord(gem) ? { ...gem, evolvesInto: null } : gem,
          ]),
        )
      : state.gems,
  }),
  3: (state) => ({ ...state, monsters: {}, viewingMonster: null }),
  4: (state) => ({
    ...state,
    monsters: isRecord(state.monsters)
      ? Object.fromEntries(
          Object.entries(state.monsters).map(([id, monster]) => [
            id,
            isRecord(monster) ? { ...monster, loot: [] } : monster,
          ]),
        )
      : state.monsters,
  }),
  5: (state) => ({ ...state, rolls: [] }),
  6: (state) => {
    const unhurt = (beings: unknown) =>
      isRecord(beings)
        ? Object.fromEntries(
            Object.entries(beings).map(([id, being]) => [
              id,
              isRecord(being) ? { ...being, wounds: 0 } : being,
            ]),
          )
        : beings;
    return { ...state, characters: unhurt(state.characters), monsters: unhurt(state.monsters) };
  },
  7: (state) => ({ ...state, maps: {}, viewingMap: null }),
  8: (state) => {
    const withField = (items: unknown, field: Record<string, unknown>) =>
      isRecord(items)
        ? Object.fromEntries(
            Object.entries(items).map(([id, item]) => [
              id,
              isRecord(item) ? { ...item, ...field } : item,
            ]),
          )
        : items;
    return {
      ...state,
      gems: withField(state.gems, { area: 'single' }),
      weapons: withField(state.weapons, { range: 1 }),
    };
  },
  9: (state) => ({ ...state, fight: null }),
  10: (state) => ({ ...state, spoils: [] }),
  11: (state) => {
    const eachOf = (items: unknown, change: (item: Record<string, unknown>) => unknown) =>
      isRecord(items)
        ? Object.fromEntries(
            Object.entries(items).map(([id, item]) => [id, isRecord(item) ? change(item) : item]),
          )
        : items;
    const skillOf = (area: unknown) => {
      const known = SKILL_AREAS.find((each: SkillArea) => each === area) ?? 'single';
      return { ...PLAIN_SKILL, area: known, size: known === 'line' ? LINE_SIZE_BEFORE : 1 };
    };
    return {
      ...state,
      gems: eachOf(state.gems, ({ area, ...gem }) => ({ ...gem, skill: skillOf(area) })),
      characters: eachOf(state.characters, (character) => ({ ...character, skills: [] })),
      monsters: eachOf(state.monsters, (monster) => ({ ...monster, weapons: [], skills: [] })),
    };
  },
  12: (state) => {
    const fight = state.fight;
    if (!isRecord(fight) || !Array.isArray(fight.fighters)) {
      return state;
    }
    const fighters = fight.fighters.map((fighter: unknown) =>
      isRecord(fighter) ? { ...fighter, cooldowns: {} } : fighter,
    );
    return { ...state, fight: { ...fight, fighters } };
  },
  13: (state) => {
    const skillTypes = ['weaponSkill', 'monsterSkill'];
    const oneSkill = (gem: Record<string, unknown>) => {
      if (!skillTypes.includes(String(gem.type)) || !isRecord(gem.skill)) {
        return gem;
      }
      const { attack, range, ...skill } = gem.skill;
      const monster = gem.type === 'monsterSkill';
      const bonus = isRecord(gem.bonus) ? gem.bonus : {};
      const damage = (Number(bonus.damage) || 0) + (monster ? Number(attack) || 0 : 0);
      return {
        ...gem,
        type: 'skill',
        bonus: damage === 0 ? bonus : { ...bonus, damage },
        skill: { ...skill, range: monster ? range : null },
      };
    };
    const gems = isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => [id, isRecord(gem) ? oneSkill(gem) : gem]),
        )
      : state.gems;
    const reward = (each: unknown) =>
      isRecord(each) && Array.isArray(each.types)
        ? {
            ...each,
            types: [
              ...new Set(
                each.types.map((type: unknown) =>
                  skillTypes.includes(String(type)) ? 'skill' : type,
                ),
              ),
            ],
          }
        : each;
    const row = (each: unknown) =>
      isRecord(each) && Array.isArray(each.rewards)
        ? { ...each, rewards: each.rewards.map(reward) }
        : each;
    const monsters = isRecord(state.monsters)
      ? Object.fromEntries(
          Object.entries(state.monsters).map(([id, monster]) => [
            id,
            isRecord(monster) && Array.isArray(monster.loot)
              ? { ...monster, loot: monster.loot.map(row) }
              : monster,
          ]),
        )
      : state.monsters;
    return { ...state, gems, monsters };
  },
  14: (state) => ({
    ...state,
    gems: isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => [
            id,
            isRecord(gem)
              ? {
                  ...gem,
                  extractable:
                    typeof gem.extractable === 'boolean'
                      ? gem.extractable
                      : !WEAPON_GEM_TYPES.includes(String(gem.type)),
                }
              : gem,
          ]),
        )
      : state.gems,
  }),
  15: (state) => {
    const withoutFamily = (items: unknown) =>
      isRecord(items)
        ? Object.fromEntries(
            Object.entries(items).map(([id, item]) => [
              id,
              isRecord(item) ? { ...item, family: item.family ?? null } : item,
            ]),
          )
        : items;
    return {
      ...state,
      gemFamilies: state.gemFamilies ?? {},
      monsterFamilies: state.monsterFamilies ?? {},
      gems: withoutFamily(state.gems),
      monsters: withoutFamily(state.monsters),
    };
  },
  16: (state) => ({
    ...state,
    gems: isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => {
            if (!isRecord(gem)) {
              return [id, gem];
            }
            const { evolvesInto, ...rest } = gem;
            const evolutions =
              typeof evolvesInto === 'string' ? [{ from: 1, to: 20, gem: evolvesInto }] : [];
            return [id, { ...rest, evolutions: rest.evolutions ?? evolutions }];
          }),
        )
      : state.gems,
  }),
  17: (state) => ({
    ...state,
    world: isRecord(state.world)
      ? state.world
      : emptyWorld(OLD_WORLD_NAME, OLD_WORLD_WIDTH, OLD_WORLD_HEIGHT),
    viewingWorld: state.viewingWorld ?? false,
  }),
  18: (state) => ({ ...state, places: state.places ?? {}, paths: state.paths ?? {} }),
  19: (state) => ({ ...state, journey: state.journey ?? { place: null, day: 1 } }),
  20: (state) => ({
    ...state,
    places: isRecord(state.places)
      ? Object.fromEntries(
          Object.entries(state.places).map(([id, place]) => [
            id,
            isRecord(place) ? { ...place, maps: place.maps ?? [] } : place,
          ]),
        )
      : state.places,
  }),
  21: (state) => ({
    ...state,
    world: isRecord(state.world)
      ? { ...state.world, rivers: state.world.rivers ?? [] }
      : state.world,
  }),
  22: (state) => {
    const journey = isRecord(state.journey) ? state.journey : {};
    const { day, ...rest } = journey;
    return {
      ...state,
      journey: { ...rest, time: (Number(day ?? 1) - 1) * MINUTES_PER_DAY + FIRST_MORNING },
      paths: isRecord(state.paths)
        ? Object.fromEntries(
            Object.entries(state.paths).map(([id, path]) => {
              if (!isRecord(path)) {
                return [id, path];
              }
              const { days, ...kept } = path;
              return [id, { ...kept, minutes: Number(days) * MINUTES_PER_DAY }];
            }),
          )
        : state.paths,
    };
  },
  23: (state) => {
    const fight = state.fight;
    if (!isRecord(fight) || !Array.isArray(fight.fighters)) {
      return state;
    }
    const fighters = fight.fighters.map((fighter: unknown) =>
      isRecord(fighter)
        ? { ...fighter, facing: fighter.side === 'foes' ? 'left' : 'right' }
        : fighter,
    );
    return { ...state, fight: { ...fight, fighters } };
  },
  24: (state) => {
    const fight = state.fight;
    if (!isRecord(fight) || !Array.isArray(fight.fighters)) {
      return state;
    }
    const fighters = fight.fighters.map((fighter: unknown) =>
      isRecord(fighter) ? { ...fighter, stunnedRound: 0 } : fighter,
    );
    return { ...state, fight: { ...fight, fighters } };
  },
};
