import type { BattleMap } from '../core/map/battleMap.ts';
import type { GameState } from '../core/state/gameState.ts';

type Loose = Readonly<Record<string, unknown>>;

const OLD: Readonly<Record<string, Readonly<Record<string, Loose>>>> = {
  monsters: {
    monster_crystal_beetle: { name: 'Escarabat de cristall' },
    monster_quartz_guardian: { name: 'Guardià de quars' },
  },
  gems: {
    gem_core_crystal_beetle: {
      name: 'Ànima d’escarabat de cristall',
      description: 'Una closca de vidre blau que gairebé no es pot ratllar.',
    },
    gem_core_quartz_guardian: {
      name: 'Ànima de guardià de quars',
      description: 'Una mola de quars que va ser posada a vigilar i no ha deixat mai de fer-ho.',
    },
    gem_core_blue_wisp: { description: 'Una llum que sura i no para quieta.' },
    gem_core_vein_heart: { description: 'El cristall que batega al fons de la vena blava.' },
    gem_monster_crystal_mend: { description: 'Toca un altre guardià i les esquerdes es tanquen.' },
  },
  monsterFamilies: {
    family_monster_vein: { name: 'Guardians de la vena' },
  },
  gemFamilies: {
    family_gem_vein: {
      description:
        'El poder dels guardians de cristall: tallar armadures, curar-se entre ells i esclatar.',
    },
  },
  places: {
    place_blue_vein: {
      description:
        'Sota la Font Negra, darrere una porta que els primers miners van tapiar, hi ha una vena de cristall blau que encara batega.',
    },
  },
};

const OLD_MARKS: readonly string[] = [
  'Gravat a la llinda, amb lletres molt velles: «Porta dels vells. Qui baixi, que baixi amb pedres bones i amb companys de confiança.»',
  'Una fletxa gravada apunta a ponent, cap a la Font Negra. Al costat, mig esborrat: «Sota l’aigua negra, la porta dels vells. Només per a qui porti pedres bones.»',
];

const OLD_NOTES_START = 'Masmorra secreta i molt més dura que la resta de la vall';
const OLD_NOTES_SIGN = 'Els escarabats aguanten';

function renewedRecord(
  current: Readonly<Record<string, Loose>>,
  sample: Readonly<Record<string, Loose>>,
  old: Readonly<Record<string, Loose>>,
): Readonly<Record<string, Loose>> {
  let changed = false;
  const next = Object.fromEntries(
    Object.entries(current).map(([id, item]) => {
      const was = old[id];
      const fresh = sample[id];
      if (!was || !fresh || !Object.entries(was).every(([key, value]) => item[key] === value)) {
        return [id, item];
      }
      changed = true;
      return [
        id,
        { ...item, ...Object.fromEntries(Object.keys(was).map((key) => [key, fresh[key]])) },
      ];
    }),
  );
  return changed ? next : current;
}

function renewedMap(map: BattleMap, sample: BattleMap | undefined): BattleMap {
  if (!sample) {
    return map;
  }
  let changed = false;
  const secrets = map.secrets.map((secret) => {
    const fresh = sample.secrets.find((each) => each.id === secret.id);
    if (secret.text !== undefined && OLD_MARKS.includes(secret.text) && fresh?.text) {
      changed = true;
      return { ...secret, text: fresh.text };
    }
    return secret;
  });
  const missing = sample.secrets.filter(
    (secret) =>
      secret.id === 'secret_weavers_door' && !map.secrets.some((each) => each.id === secret.id),
  );
  return changed || missing.length > 0 ? { ...map, secrets: [...secrets, ...missing] } : map;
}

export function withWeavers(state: GameState, sample: GameState): GameState {
  const loose = state as unknown as Readonly<Record<string, Readonly<Record<string, Loose>>>>;
  const fresh = sample as unknown as Readonly<Record<string, Readonly<Record<string, Loose>>>>;
  const renamed = Object.fromEntries(
    Object.entries(OLD).map(([field, old]) => [
      field,
      renewedRecord(loose[field] ?? {}, fresh[field] ?? {}, old),
    ]),
  ) as unknown as Partial<GameState>;
  const place = renamed.places?.place_blue_vein ?? state.places.place_blue_vein;
  const samplePlace = sample.places.place_blue_vein;
  const places =
    place &&
    samplePlace &&
    place.notes.startsWith(OLD_NOTES_START) &&
    place.notes.includes(OLD_NOTES_SIGN)
      ? { ...(renamed.places ?? state.places), [place.id]: { ...place, notes: samplePlace.notes } }
      : (renamed.places ?? state.places);
  const maps = Object.fromEntries(
    Object.entries(state.maps).map(([id, map]) => [id, renewedMap(map, sample.maps[id])]),
  );
  const next: GameState = { ...state, ...renamed, places, maps };
  const same = (Object.keys(next) as (keyof GameState)[]).every((key) =>
    key === 'maps'
      ? Object.entries(maps).every(([id, map]) => map === state.maps[id])
      : next[key] === state[key],
  );
  return same ? state : next;
}
