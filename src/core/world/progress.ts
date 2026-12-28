import type { GameState } from '../state/gameState.ts';
import type { Place } from './places.ts';

export interface Progress {
  readonly wonMaps: readonly string[];
  readonly completedPlaces: readonly string[];
  readonly beaten: readonly string[];
  readonly arena?: readonly string[];
  readonly visited?: readonly string[];
  readonly roadMet?: Readonly<Record<string, number>>;
  readonly rumourNight?: number;
  readonly rankRewards?: readonly number[];
  readonly veinMood?: 'overloaded' | 'healing' | 'weak';
  readonly chapters?: readonly number[];
  readonly joined?: 'order' | 'balance' | 'rupture';
}

export const NO_PROGRESS: Progress = { wonMaps: [], completedPlaces: [], beaten: [] };

export function withBeaten(state: GameState, templates: readonly string[]): GameState {
  const fresh = templates.filter(
    (template, index) =>
      !state.progress.beaten.includes(template) && templates.indexOf(template) === index,
  );
  return fresh.length === 0
    ? state
    : { ...state, progress: { ...state.progress, beaten: [...state.progress.beaten, ...fresh] } };
}

export function wasBeaten(state: GameState, template: string): boolean {
  return state.progress.beaten.includes(template);
}

export type ProgressAction =
  | { readonly type: 'markMapWon'; readonly map: string; readonly won: boolean }
  | { readonly type: 'markPlaceCompleted'; readonly place: string; readonly completed: boolean };

function toggled(list: readonly string[], id: string, on: boolean): readonly string[] {
  const without = list.filter((each) => each !== id);
  return on ? [...without, id] : without;
}

function guildTargets(state: GameState): Set<string> {
  return new Set(
    Object.values(state.quests)
      .filter((quest) => quest.guild !== undefined)
      .flatMap((quest) => quest.steps)
      .flatMap((step) => (step.check?.kind === 'beaten' ? [step.check.template] : [])),
  );
}

export function fightMaps(state: GameState, place: Place): string[] {
  const placed = new Set(Object.values(state.places).flatMap((each) => each.maps));
  const reached = [...place.maps];
  for (let index = 0; index < reached.length; index += 1) {
    for (const exit of state.maps[reached[index] ?? '']?.exits ?? []) {
      if (exit.to && exit.to in state.maps && !placed.has(exit.to) && !reached.includes(exit.to)) {
        reached.push(exit.to);
      }
    }
  }
  const targets = guildTargets(state);
  return reached.filter((map) =>
    (state.maps[map]?.foes ?? []).some((foe) => !targets.has(foe.template)),
  );
}

export function placeCompleted(state: GameState, place: Place): boolean {
  const fights = fightMaps(state, place);
  return (
    state.progress.completedPlaces.includes(place.id) ||
    (fights.length > 0 && fights.every((map) => state.progress.wonMaps.includes(map)))
  );
}

export function withMapWon(state: GameState, map: string): GameState {
  return state.progress.wonMaps.includes(map)
    ? state
    : { ...state, progress: { ...state.progress, wonMaps: [...state.progress.wonMaps, map] } };
}

export function reduceProgress(state: GameState, action: ProgressAction): GameState {
  if (action.type === 'markMapWon') {
    return action.map in state.maps
      ? {
          ...state,
          progress: {
            ...state.progress,
            wonMaps: toggled(state.progress.wonMaps, action.map, action.won),
          },
        }
      : state;
  }
  return action.place in state.places
    ? {
        ...state,
        progress: {
          ...state.progress,
          completedPlaces: toggled(state.progress.completedPlaces, action.place, action.completed),
        },
      }
    : state;
}

export function withMapReached(state: GameState, from: string, to: string): GameState {
  const placeOf = (map: string) =>
    Object.values(state.places).find((place) => place.maps.includes(map));
  const target = placeOf(to);
  const origin = placeOf(from);
  if (!target || target.discovered) {
    return state;
  }
  const paths = Object.fromEntries(
    Object.entries(state.paths).map(([id, path]) => {
      const joins =
        origin !== undefined &&
        [path.from, path.to].includes(origin.id) &&
        [path.from, path.to].includes(target.id);
      return [id, joins ? { ...path, discovered: true } : path];
    }),
  );
  return {
    ...state,
    places: { ...state.places, [target.id]: { ...target, discovered: true } },
    paths,
  };
}
