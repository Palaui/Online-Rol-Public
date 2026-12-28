import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { PLACE_KINDS, type Place, type PlaceKind } from '../core/world/places.ts';
import { fightMaps, placeCompleted } from '../core/world/progress.ts';
import { type Region, regionOf } from '../core/world/regions.ts';
import { button, element } from './dom.ts';
import { kindName, openPlaceEditor } from './placePanels.ts';

const KIND_MARKS: Readonly<Record<PlaceKind, string>> = {
  city: '🏙',
  village: '🏘',
  castle: '🏰',
  dungeon: '🕳',
  mine: '⛏',
  ruins: '🏚',
  tower: '🗼',
  temple: '⛪',
  camp: '⛺',
  farm: '🏡',
  shrine: '🕯',
  well: '⛲',
  fold: '🐑',
  anchor: '💠',
};

export function progressNote(state: GameState, place: Place): string[] {
  if (placeCompleted(state, place)) {
    return [text('place_completed')];
  }
  const fights = fightMaps(state, place);
  const won = fights.filter((map) => state.progress.wonMaps.includes(map)).length;
  return fights.length > 0 && won > 0
    ? [text('place_fights_won', { value: won, total: fights.length })]
    : [];
}

export function placeMark(kind: PlaceKind): string {
  return KIND_MARKS[kind];
}

export function listedPlaces(state: GameState): Place[] {
  return Object.values(state.places)
    .filter((place) => state.profile === 'master' || place.discovered)
    .sort((a, b) => a.name.localeCompare(b.name, 'ca'));
}

export function goToPlace(store: Store, brush: Brush, place: Place): void {
  brush.set({ worldFocus: place.tile });
  if (store.getState().profile === 'master') {
    store.dispatch({ type: 'viewWorld', open: true });
  } else {
    brush.set({ playerView: 'world', mapView: 'world' });
  }
}

function placeRow(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  place: Place,
  onOpen: () => void,
): HTMLElement {
  const state = store.getState();
  const isMaster = state.profile === 'master';
  const open = button('catalogue__entry', place.name, onOpen);
  const routes = Object.values(state.paths).filter(
    (path) => path.from === place.id || path.to === place.id,
  ).length;
  open.append(
    element('span', 'catalogue__icon catalogue__mark', [placeMark(place.kind)]),
    element('span', 'catalogue__text', [
      element('strong', '', [place.name]),
      element('small', '', [
        [
          kindName(place.kind),
          ...(isMaster && !place.discovered ? [text('place_hidden')] : []),
          ...(isMaster && place.maps.length > 0
            ? [text('place_map_count', { value: place.maps.length })]
            : []),
          ...(isMaster && routes > 0 ? [text('place_path_count', { value: routes })] : []),
          ...progressNote(state, place),
        ].join(' · '),
      ]),
    ]),
  );
  if (isMaster && !place.discovered) {
    open.classList.add('catalogue__entry--hidden');
  }
  const go = button('round-button catalogue__edit', text('place_go', { name: place.name }), () =>
    goToPlace(store, brush, place),
  );
  go.textContent = '📍';
  const tools = [go];
  if (isMaster) {
    const edit = button('round-button catalogue__edit', text('edit', { name: place.name }), () =>
      openPlaceEditor(root, store, place, place.tile),
    );
    edit.textContent = '✎';
    tools.unshift(edit);
  }
  return element('div', 'catalogue__row', [open, ...tools]);
}

export function placeSections(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  onOpen: (place: Place) => void,
  shows: (region: Region) => boolean = () => true,
): HTMLElement[] {
  const state = store.getState();
  const isMaster = state.profile === 'master';
  const places = listedPlaces(state).filter((place) => shows(regionOf(place)));
  const sections = PLACE_KINDS.flatMap((kind) => {
    const ofKind = places.filter((place) => place.kind === kind);
    return ofKind.length === 0
      ? []
      : [
          element('div', 'catalogue__section', [
            element('h3', '', [`${placeMark(kind)} ${kindName(kind)} · ${ofKind.length}`]),
          ]),
          element(
            'div',
            'catalogue__list',
            ofKind.map((place) => placeRow(root, store, brush, place, () => onOpen(place))),
          ),
        ];
  });
  return [
    ...(sections.length > 0
      ? sections
      : [element('p', 'field__hint', [text(isMaster ? 'places_empty' : 'places_none_known')])]),
    ...(isMaster ? [element('p', 'field__hint', [text('places_add_hint')])] : []),
  ];
}
