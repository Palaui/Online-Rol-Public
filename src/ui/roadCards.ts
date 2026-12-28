import { text } from '../content/text/texts.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { placeName } from '../core/world/places.ts';
import { fittingRoadMaps, roadChance, roadKind, roadMaps } from '../core/world/roadEncounters.ts';
import { isNight } from '../core/world/sun.ts';
import { element, textButton } from './dom.ts';

export function renderWaylaid(store: Store, state: GameState, floating = false): HTMLElement[] {
  const waylaid = state.journey.waylaid;
  if (!waylaid) {
    return [];
  }
  if (state.profile !== 'master') {
    return [
      element('section', floating ? 'section decision route-stop' : 'section decision', [
        element('p', 'decision__question', [`🛤 ${text('road_player_wait')}`]),
      ]),
    ];
  }
  const path = waylaid.path ? state.paths[waylaid.path] : undefined;
  const fitting = fittingRoadMaps(state, path ?? null);
  const all = path ? fitting : roadMaps(state);
  const offered = all.find((map) => map.id === waylaid.offered);
  const ordered = offered ? [offered, ...all.filter((map) => map !== offered)] : all;
  const here = state.journey.place ?? undefined;
  const there = path ? (path.from === here ? path.to : path.from) : undefined;
  const choices = ordered.map((map) =>
    textButton(
      map === offered ? 'text-button text-button--primary' : 'text-button',
      map === offered ? `⭐ ${map.name}` : map.name,
      () => store.dispatch({ type: 'meetOnRoad', map: map.id }),
    ),
  );
  return [
    element('section', floating ? 'section decision route-stop' : 'section decision', [
      element('header', 'section__header', [element('h2', '', [`🛤 ${text('road_title')}`])]),
      element('p', 'decision__question', [
        path
          ? text('road_question', { from: placeName(state, here), to: placeName(state, there) })
          : text('road_forced'),
      ]),
      element('p', 'field__hint', [text('road_master_picks')]),
      element('div', 'party__tools road-choices', [
        ...choices,
        textButton('text-button', text(path ? 'road_none' : 'road_cancel'), () =>
          store.dispatch({ type: 'meetOnRoad', map: null }),
        ),
      ]),
      ...(choices.length === 0 ? [element('p', 'field__hint', [text('road_no_maps')])] : []),
    ]),
  ];
}

export function roadsSection(store: Store, state: GameState): HTMLElement {
  const quiet = state.journey.quiet === true;
  const here = state.journey.place;
  const paths = Object.values(state.paths).filter((path) => path.from === here || path.to === here);
  const ranked = [...paths].sort((a, b) => roadChance(state, b) - roadChance(state, a));
  const chances = ranked.map((path) => {
    const other = path.from === here ? path.to : path.from;
    return element('li', '', [
      text('road_chance', {
        to: placeName(state, other),
        kind: text(`road_kind_${roadKind(state, path)}`),
        value: quiet ? 0 : roadChance(state, path),
      }),
    ]);
  });
  const force = textButton('text-button text-button--primary', `🛤 ${text('road_force')}`, () =>
    store.dispatch({ type: 'waylay' }),
  );
  force.disabled = state.fight !== null || state.journey.waylaid !== undefined;
  return element('section', 'section master-roads', [
    element('header', 'section__header', [
      element('h2', 'section__title', [text('road_section')]),
      element('div', 'section__tools', [
        textButton('text-button', text(quiet ? 'road_turn_on' : 'road_turn_off'), () =>
          store.dispatch({ type: 'quietRoads', quiet: !quiet }),
        ),
        force,
      ]),
    ]),
    ...(force.disabled ? [element('p', 'field__hint', [text('road_force_busy')])] : []),
    element('p', 'field__hint', [
      roadMaps(state).length === 0
        ? text('road_none_marked')
        : quiet
          ? text('road_quiet')
          : text(isNight(state.journey.time) ? 'road_night' : 'road_day', {
              value: roadMaps(state).length,
              paths: chances.length,
            }),
    ]),
    ...(chances.length > 0 ? [element('ul', 'master-roads__list', chances)] : []),
  ]);
}
