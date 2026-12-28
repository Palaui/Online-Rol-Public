import type { GameState } from '../state/gameState.ts';
import { pathSeen } from './places.ts';
import { travelMinutes } from './weather.ts';

interface Route {
  readonly legs: readonly string[];
  readonly stops: readonly string[];
  readonly minutes: number;
}

export type RouteChoice = 'stop' | 'go';

export interface Heading {
  readonly to: string;
  readonly votes: Readonly<Record<string, RouteChoice>>;
}

export interface Proposal extends Heading {
  readonly by: string;
}

function routeBetween(state: GameState, from: string, to: string): Route | null {
  if (from === to || !(from in state.places) || !(to in state.places)) {
    return null;
  }
  const known = Object.values(state.paths).filter((path) => pathSeen(state, path));
  const spent = new Map<string, number>([[from, 0]]);
  const came = new Map<string, { readonly place: string; readonly path: string }>();
  const done = new Set<string>();
  for (;;) {
    let here: string | null = null;
    for (const [place, minutes] of spent) {
      if (!done.has(place) && (here === null || minutes < (spent.get(here) ?? Infinity))) {
        here = place;
      }
    }
    if (here === null || here === to) {
      break;
    }
    done.add(here);
    const sofar = spent.get(here) ?? 0;
    for (const path of known) {
      const next = path.from === here ? path.to : path.to === here ? path.from : null;
      if (next === null || done.has(next)) {
        continue;
      }
      const minutes = sofar + travelMinutes(state, path);
      if (minutes < (spent.get(next) ?? Infinity)) {
        spent.set(next, minutes);
        came.set(next, { place: here, path: path.id });
      }
    }
  }
  const minutes = spent.get(to);
  if (minutes === undefined) {
    return null;
  }
  const legs: string[] = [];
  const stops: string[] = [];
  for (let at = to; at !== from; ) {
    const step = came.get(at);
    if (!step) {
      return null;
    }
    legs.unshift(step.path);
    stops.unshift(at);
    at = step.place;
  }
  return { legs, stops, minutes };
}

export function routeFromHere(state: GameState, to: string): Route | null {
  const here = state.journey.place;
  return here === null ? null : routeBetween(state, here, to);
}
