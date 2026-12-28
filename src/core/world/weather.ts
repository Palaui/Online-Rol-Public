import type { BattleMap } from '../map/battleMap.ts';
import { travelFactor } from '../mounts/mounts.ts';
import type { GameState } from '../state/gameState.ts';
import { CYCLE_DAYS, calendarOf } from './calendar.ts';
import type { WorldPath } from './places.ts';
import { MINUTES_PER_DAY } from './travelTime.ts';
import { worldTerrainAt } from './worldMap.ts';

export const WEATHERS = ['clear', 'cloudy', 'rain', 'fog', 'storm', 'snow'] as const;
export type Weather = (typeof WEATHERS)[number];

export const WEATHER_ICONS: Readonly<Record<Weather, string>> = {
  clear: '☀️',
  cloudy: '☁️',
  rain: '🌧️',
  fog: '🌁',
  storm: '⛈️',
  snow: '🌨️',
};

export const WEATHER_CYCLE: readonly Weather[] = [
  'clear',
  'clear',
  'cloudy',
  'rain',
  'rain',
  'cloudy',
  'clear',
  'fog',
  'fog',
  'clear',
  'clear',
  'cloudy',
  'storm',
  'rain',
  'cloudy',
  'clear',
  'clear',
  'fog',
  'cloudy',
  'rain',
  'clear',
  'clear',
  'cloudy',
  'snow',
  'snow',
  'cloudy',
  'clear',
  'fog',
  'storm',
  'clear',
];

const HIGH_GROUND = ['mountains', 'snow'];
const SHELTERED_STYLES = ['cave', 'mine', 'dungeon'];

export interface WeatherToday {
  readonly day: number;
  readonly weather: Weather;
}

export type WeatherAction = { readonly type: 'setWeather'; readonly weather: Weather | null };

function dayIndex(time: number): number {
  return Math.floor(Math.max(0, time) / MINUTES_PER_DAY);
}

function onHighGround(state: GameState): boolean {
  const place = state.journey.place ? state.places[state.journey.place] : undefined;
  const terrain = place ? worldTerrainAt(state.world, place.tile) : null;
  return terrain !== null && HIGH_GROUND.includes(terrain);
}

export function weatherToday(state: GameState): Weather {
  return weatherOnDay(state, state.journey.time);
}

export function weatherTomorrow(state: GameState): Weather {
  return weatherOnDay(state, state.journey.time + MINUTES_PER_DAY);
}

function weatherOnDay(state: GameState, time: number): Weather {
  const set = state.journey.weatherToday;
  const planned =
    set && set.day === dayIndex(time)
      ? set.weather
      : (WEATHER_CYCLE[(calendarOf(time).day - 1) % CYCLE_DAYS] ?? 'clear');
  if (onHighGround(state) && (planned === 'rain' || planned === 'storm')) {
    return 'snow';
  }
  return planned;
}

function isSheltered(map: BattleMap): boolean {
  return map.sheltered === true || SHELTERED_STYLES.includes(map.style);
}

export function weatherOn(state: GameState, map: BattleMap): Weather | null {
  return isSheltered(map) ? null : weatherToday(state);
}

export function reduceWeather(state: GameState, action: WeatherAction): GameState {
  if (state.profile !== 'master') {
    return state;
  }
  const { weatherToday: _, ...journey } = state.journey;
  return {
    ...state,
    journey: action.weather
      ? { ...journey, weatherToday: { day: dayIndex(state.journey.time), weather: action.weather } }
      : journey,
  };
}

export const FOG_SIGHT = 2;
export const STORM_JUMPS = 1;
const SLOWER_TRAVEL: Readonly<Partial<Record<Weather, number>>> = { storm: 1.25, snow: 1.5 };
const DAMP: readonly Weather[] = ['rain', 'storm', 'snow'];

export function travelMinutes(state: GameState, path: WorldPath): number {
  return Math.round(
    (path.minutes * (SLOWER_TRAVEL[weatherToday(state)] ?? 1)) / travelFactor(state, path),
  );
}

export function weatherOfFight(state: GameState): Weather | null {
  const map = state.fight ? state.maps[state.fight.map] : undefined;
  return map ? weatherOn(state, map) : null;
}

export function fireTakes(state: GameState): boolean {
  const weather = weatherOfFight(state);
  return weather === null || !DAMP.includes(weather);
}
