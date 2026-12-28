import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { facingStep, sees } from '../../../src/core/fight/fight.ts';
import { withMountOwned } from '../../../src/core/mounts/mounts.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { CYCLE_DAYS } from '../../../src/core/world/calendar.ts';
import { MINUTES_PER_DAY } from '../../../src/core/world/travelTime.ts';
import {
  fireTakes,
  travelMinutes,
  WEATHER_CYCLE,
  weatherOn,
  weatherToday,
  weatherTomorrow,
} from '../../../src/core/world/weather.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const onDay = (state: GameState, day: number): GameState => ({
  ...state,
  journey: { ...state.journey, time: (day - 1) * MINUTES_PER_DAY + 10 * 60 },
});

describe('the weather (S 19)', () => {
  const base = { ...startedCampaign(), profile: 'master' as const };

  it('follows the day of the 30-day cycle, the same in every cycle', () => {
    expect(WEATHER_CYCLE).toHaveLength(CYCLE_DAYS);
    const rainy = WEATHER_CYCLE.indexOf('rain') + 1;
    expect(weatherToday(onDay(base, rainy))).toBe('rain');
    expect(weatherToday(onDay(base, rainy + CYCLE_DAYS * 7))).toBe('rain');
  });

  it('lets the master change today only', () => {
    const clearDay = WEATHER_CYCLE.indexOf('clear') + 1;
    const foggy = reduce(onDay(base, clearDay), { type: 'setWeather', weather: 'fog' });
    expect(weatherToday(foggy)).toBe('fog');
    expect(
      weatherToday({
        ...foggy,
        journey: { ...foggy.journey, time: foggy.journey.time + MINUTES_PER_DAY },
      }),
    ).toBe(WEATHER_CYCLE[clearDay] ?? 'clear');
    expect(weatherToday(reduce(foggy, { type: 'setWeather', weather: null }))).toBe('clear');
    expect(
      reduce({ ...foggy, profile: 'player' }, { type: 'setWeather', weather: 'storm' }).journey,
    ).toBe(foggy.journey);
  });

  it('snows instead of raining on high ground', () => {
    const rainy = onDay(base, WEATHER_CYCLE.indexOf('rain') + 1);
    const high = Object.values(rainy.places).find((place) => {
      const at = place.tile.y * rainy.world.width + place.tile.x;
      return ['^', '*'].includes(rainy.world.tiles[at] ?? '');
    });
    if (!high) {
      throw new Error('no place on high ground');
    }
    expect(weatherToday({ ...rainy, journey: { ...rainy.journey, place: high.id } })).toBe('snow');
  });

  it('never reaches caves, mines, dungeons or rooms under a roof', () => {
    const rainy = onDay(base, WEATHER_CYCLE.indexOf('rain') + 1);
    const tavern = rainy.maps.map_tavern_upstairs;
    const cave = rainy.maps.map_bat_cave;
    const meadow = rainy.maps.map_goat_meadow;
    expect(tavern && weatherOn(rainy, tavern)).toBeNull();
    expect(cave && weatherOn(rainy, cave)).toBeNull();
    expect(meadow && weatherOn(rainy, meadow)).toBe('rain');
  });
});

describe('what the weather does (S 19)', () => {
  const master = { ...startedCampaign(), profile: 'master' as const };
  const withWeather = (state: GameState, weather: 'clear' | 'fog' | 'rain' | 'storm' | 'snow') =>
    reduce(state, { type: 'setWeather', weather });

  it('makes travel longer in storms and snow, and a mount shorter on its grounds', () => {
    const hour = {
      id: 'path_hour',
      from: 'a',
      to: 'b',
      minutes: 60,
      discovered: true,
      ground: 'road' as const,
    };
    expect(travelMinutes(withWeather(master, 'clear'), hour)).toBe(60);
    expect(travelMinutes(withWeather(master, 'storm'), hour)).toBe(75);
    expect(travelMinutes(withWeather(master, 'snow'), hour)).toBe(90);
    const riding = withMountOwned(withWeather(master, 'snow'), 'mount_valley_horse');
    expect(travelMinutes(riding, hour)).toBe(45);
    expect(travelMinutes(riding, { ...hour, ground: 'mountain' })).toBe(90);
  });

  it('shortens everyone’s sight in fog, outdoors', () => {
    const meadow = master.maps.map_goat_meadow;
    if (!meadow) {
      throw new Error('no meadow');
    }
    const fight = play(withWeather(master, 'clear'), {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    });
    const hero = fight.fight?.fighters.find((each) => each.side === 'party');
    if (!hero || !fight.fight) {
      throw new Error('no hero');
    }
    const ahead = facingStep(hero.facing);
    const far = (steps: number) => ({
      ...hero,
      id: 'target',
      tile: { x: hero.tile.x + ahead.x * steps, y: hero.tile.y + ahead.y * steps },
    });
    const clearSight = [2, 3, 4, 5, 6, 7, 8].filter((steps) =>
      sees(fight, meadow, hero, far(steps)),
    );
    const foggy = withWeather(fight, 'fog');
    const fogSight = [2, 3, 4, 5, 6, 7, 8].filter((steps) => sees(foggy, meadow, hero, far(steps)));
    expect(clearSight.length - fogSight.length).toBe(2);
  });

  it('keeps fire off wet ground', () => {
    const fight = play(master, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    });
    expect(fireTakes(withWeather(fight, 'clear'))).toBe(true);
    expect(fireTakes(withWeather(fight, 'rain'))).toBe(false);
    expect(fireTakes(withWeather(fight, 'storm'))).toBe(false);
  });
});

describe('the forecast', () => {
  it('tells tomorrow’s weather from the cycle, untouched by today’s change', () => {
    const master = { ...startedCampaign(), profile: 'master' as const };
    const day = onDay(master, 4);
    const changed = reduce(day, { type: 'setWeather', weather: 'storm' });
    expect(weatherTomorrow(changed)).toBe(WEATHER_CYCLE[4]);
    expect(weatherTomorrow(onDay(master, 30))).toBe(WEATHER_CYCLE[0]);
  });
});
