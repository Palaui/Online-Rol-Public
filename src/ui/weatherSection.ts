import { text } from '../content/text/texts.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { WEATHER_ICONS, WEATHERS, weatherToday } from '../core/world/weather.ts';
import { element } from './dom.ts';
import { field, selectList } from './formControls.ts';

const FROM_CYCLE = '';

export function weatherSection(store: Store, state: GameState): HTMLElement {
  const today = weatherToday(state);
  const set = state.journey.weatherToday?.weather ?? FROM_CYCLE;
  return element('section', 'section master-weather', [
    element('header', 'section__header', [
      element('h2', 'section__title', [text('weather_section')]),
    ]),
    element('p', 'field__hint', [
      text('weather_now', { icon: WEATHER_ICONS[today], name: text(`weather_${today}`) }),
    ]),
    field(
      text('weather_today'),
      selectList(
        text('weather_today'),
        [
          { value: FROM_CYCLE, label: text('weather_from_cycle') },
          ...WEATHERS.map((weather) => ({
            value: weather,
            label: `${WEATHER_ICONS[weather]} ${text(`weather_${weather}`)}`,
          })),
        ],
        set,
        (chosen) => {
          const weather = WEATHERS.find((each) => each === chosen) ?? null;
          store.dispatch({ type: 'setWeather', weather });
        },
      ),
      text('weather_today_hint'),
    ),
  ]);
}
