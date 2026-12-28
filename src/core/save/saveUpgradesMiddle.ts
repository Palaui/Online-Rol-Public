import { iconForName } from '../gems/gems.ts';
import { PLAIN_MAP_STYLE } from '../map/battleMap.ts';
import { isRecord } from './saveCheckers.ts';
import type { Upgrade } from './saveUpgradeHelpers.ts';

export const MIDDLE_UPGRADES: Readonly<Record<number, Upgrade>> = {
  25: (state) => ({
    ...state,
    revealed: state.revealed ?? { gem: [], weapon: [], monster: [] },
  }),
  26: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? { ...map, foes: map.foes ?? [] } : map,
          ]),
        )
      : state.maps,
  }),
  27: (state) => ({
    ...state,
    fight: isRecord(state.fight) ? { ...state.fight, exploring: false } : state.fight,
  }),
  28: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? { ...map, secrets: map.secrets ?? [], found: map.found ?? {} } : map,
          ]),
        )
      : state.maps,
  }),
  29: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map)
              ? {
                  ...map,
                  sprung: map.sprung ?? [],
                  secrets: Array.isArray(map.secrets)
                    ? map.secrets.map((secret: unknown) =>
                        isRecord(secret) ? { damage: 0, size: 0, links: [], ...secret } : secret,
                      )
                    : map.secrets,
                }
              : map,
          ]),
        )
      : state.maps,
  }),
  30: (state) => ({
    ...state,
    monsters: isRecord(state.monsters)
      ? Object.fromEntries(
          Object.entries(state.monsters).map(([id, monster]) => [
            id,
            isRecord(monster) ? { adjust: {}, ...monster } : monster,
          ]),
        )
      : state.monsters,
  }),
  31: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? { style: PLAIN_MAP_STYLE, ...map } : map,
          ]),
        )
      : state.maps,
  }),
  32: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? { vendors: [], ...map } : map,
          ]),
        )
      : state.maps,
  }),
  33: (state) => ({
    ...state,
    spentUses: {},
    gems: isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => [
            id,
            isRecord(gem) && isRecord(gem.skill)
              ? { ...gem, skill: { uses: 0, restoredBy: 'short', ...gem.skill } }
              : gem,
          ]),
        )
      : state.gems,
  }),
  34: (state) => ({
    ...state,
    journey: isRecord(state.journey) ? { shortRests: [], ...state.journey } : state.journey,
  }),
  35: (state) => ({ ...state, progress: { wonMaps: [], completedPlaces: [] } }),
  36: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) && Array.isArray(map.secrets)
              ? {
                  ...map,
                  secrets: map.secrets.map((secret: unknown) =>
                    isRecord(secret) ? { contents: [], ...secret } : secret,
                  ),
                }
              : map,
          ]),
        )
      : state.maps,
  }),
  37: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? { exits: [], ...map } : map,
          ]),
        )
      : state.maps,
  }),
  38: (state) => ({
    ...state,
    places: isRecord(state.places)
      ? Object.fromEntries(
          Object.entries(state.places).map(([id, place]) => [
            id,
            isRecord(place) ? { notes: '', ...place } : place,
          ]),
        )
      : state.places,
  }),
  39: (state) => ({
    ...state,
    gems: isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => [
            id,
            isRecord(gem) ? { stride: 'walking', ...gem } : gem,
          ]),
        )
      : state.gems,
  }),
  40: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? { people: [], ...map } : map,
          ]),
        )
      : state.maps,
  }),
  41: (state) => ({
    ...state,
    monsters: isRecord(state.monsters)
      ? Object.fromEntries(
          Object.entries(state.monsters).map(([id, monster]) => [
            id,
            isRecord(monster) ? { size: 1, ...monster } : monster,
          ]),
        )
      : state.monsters,
  }),
  42: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) && Array.isArray(map.people)
              ? {
                  ...map,
                  people: map.people.map((person: unknown) =>
                    isRecord(person) ? { healPrice: 0, ...person } : person,
                  ),
                }
              : map,
          ]),
        )
      : state.maps,
  }),
  43: (state) => ({
    ...state,
    gems: isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => [
            id,
            isRecord(gem) ? { casts: null, ...gem } : gem,
          ]),
        )
      : state.gems,
  }),
  44: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) && Array.isArray(map.people)
              ? {
                  ...map,
                  people: map.people.map((person: unknown) =>
                    isRecord(person) ? { unfixes: false, ...person } : person,
                  ),
                }
              : map,
          ]),
        )
      : state.maps,
  }),
  45: (state) => ({ ...state, playMode: 'role' }),
  46: (state) => ({ log: [], ...state }),
  47: (state) => ({ creation: null, ...state }),
  48: (state) => ({
    ...state,
    weapons: isRecord(state.weapons)
      ? Object.fromEntries(
          Object.entries(state.weapons).map(([id, weapon]) => [
            id,
            isRecord(weapon)
              ? { icon: iconForName(typeof weapon.name === 'string' ? weapon.name : ''), ...weapon }
              : weapon,
          ]),
        )
      : state.weapons,
  }),
};
