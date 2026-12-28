import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import { placeToOpen } from '../core/master/recommendations.ts';
import type { GameState } from '../core/state/gameState.ts';
import { directs } from '../core/state/playMode.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';

export type ShowMap = (map: string) => void;

export function mapShower(store: Store, brush: Brush): ShowMap {
  return (map) => {
    if (store.getState().profile === 'master') {
      store.dispatch({ type: 'viewMap', map });
    } else {
      brush.set({ playerView: 'fight', mapView: 'local' });
    }
  };
}

export function arrivalKey(state: GameState): string | null {
  const place = placeToOpen(state);
  return place && state.playMode === 'videogame' ? `${place}@${state.journey.time}` : null;
}

export function renderArrival(store: Store, brush: Brush, show: ShowMap): HTMLElement[] {
  const state = store.getState();
  const key = arrivalKey(state);
  const place = state.journey.place === null ? undefined : state.places[state.journey.place];
  if (!key || !place || brush.get().arrivalLeft === key) {
    return [];
  }
  return [
    element('section', 'section decision route-stop', [
      element('header', 'section__header', [
        element('h2', '', [text('arrival_title', { place: place.name })]),
      ]),
      ...placeEntries(store, show),
      element('div', 'party__tools', [
        textButton('text-button', text('prompt_later'), () => brush.set({ arrivalLeft: key })),
      ]),
    ]),
  ];
}

export function placeEntries(store: Store, show: ShowMap): HTMLElement[] {
  const state = store.getState();
  const here = state.journey.place === null ? undefined : state.places[state.journey.place];
  if (!directs(state)) {
    return !state.fight && (here?.maps.length ?? 0) > 0
      ? [element('p', 'field__hint', [text('place_master_opens')])]
      : [];
  }
  if (state.fight) {
    const map = state.fight.map;
    const name = state.maps[map]?.name ?? '';
    return [
      element('div', 'place-entries', [
        textButton('text-button text-button--primary', text('enter_back', { name }), () =>
          show(map),
        ),
      ]),
    ];
  }
  const maps = (here?.maps ?? []).flatMap((id) => {
    const map = state.maps[id];
    return map ? [map] : [];
  });
  if (maps.length === 0) {
    return [];
  }
  return [
    element(
      'div',
      'place-entries',
      maps.map((map) =>
        textButton(
          'text-button text-button--primary',
          text('enter_map', { name: map.name }),
          () => {
            store.dispatch({
              type: 'startFight',
              map: map.id,
              characters: Object.keys(store.getState().characters),
              monsters: [],
              exploring: true,
            });
            show(map.id);
          },
        ),
      ),
    ),
  ];
}
