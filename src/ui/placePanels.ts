import { type TextKey, text } from '../content/text/texts.ts';
import { durationText } from '../content/text/timeText.ts';
import { voters } from '../core/decisions/decisions.ts';
import { LONGEST_DESCRIPTION } from '../core/gems/editing.ts';
import type { Tile } from '../core/map/battleMap.ts';
import { sceneAt } from '../core/scenes/scenes.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { PATH_GROUNDS, type PathGround, workedOutGround } from '../core/world/pathGround.ts';
import { placeFacts } from '../core/world/placeFacts.ts';
import {
  LONGEST_NOTES,
  PLACE_KINDS,
  PLACE_SIGNS,
  type Place,
  type PlaceDraft,
  type PlaceKind,
  type PlaceSign,
  pathSeen,
  placeProblems,
  placeStyle,
  SIGN_ICONS,
} from '../core/world/places.ts';
import { REGIONS, type Region, regionOf } from '../core/world/regions.ts';
import { nearestTravel, TRAVEL_STEPS } from '../core/world/travelTime.ts';
import { LONGEST_WORLD_NAME } from '../core/world/worldMap.ts';
import { button, closeButton, element, escapedHtml, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { choices, field, stepper, textInput, toggles } from './formControls.ts';
import { styleName } from './mapStyleNames.ts';
import { placeEntries, type ShowMap } from './placeEntries.ts';
import { problemText } from './problemText.ts';
import { travelButton } from './routeCards.ts';
import { openSceneEditor } from './sceneEditor.ts';

const KIND_KEYS: Readonly<Record<PlaceKind, TextKey>> = {
  city: 'place_city',
  village: 'place_village',
  castle: 'place_castle',
  dungeon: 'place_dungeon',
  ruins: 'place_ruins',
  tower: 'place_tower',
  mine: 'place_mine',
  temple: 'place_temple',
  camp: 'place_camp',
  farm: 'place_farm',
  shrine: 'place_shrine',
  well: 'place_well',
  fold: 'place_fold',
  anchor: 'place_anchor',
};

const SEED_RANGE = 1_000_000;

export function regionName(region: Region): string {
  return text(`region_${region}`);
}

export function kindName(kind: PlaceKind): string {
  return text(KIND_KEYS[kind]);
}

function routesOf(state: GameState, place: Place) {
  return Object.values(state.paths).flatMap((path) => {
    const other = path.from === place.id ? path.to : path.to === place.id ? path.from : null;
    const target = other === null ? undefined : state.places[other];
    return target ? [{ path, target }] : [];
  });
}

function pathRows(store: Store, place: Place): HTMLElement[] {
  return routesOf(store.getState(), place).map(({ path, target }) => {
    let minutes = path.minutes;
    let discovered = path.discovered;
    let hidden = path.hidden === true;
    let ground: PathGround | null = path.ground ?? null;
    const save = () =>
      store.dispatch({ type: 'savePath', id: path.id, minutes, discovered, hidden, ground });
    const worked = workedOutGround(store.getState(), path);
    const remove = button('round-button', text('path_delete', { name: target.name }), () => {
      store.dispatch({ type: 'deletePath', id: path.id });
      row.remove();
    });
    remove.textContent = '×';
    const row = element('div', 'place__route', [
      element('strong', '', [text('path_to', { name: target.name })]),
      stepper(
        text('path_time'),
        TRAVEL_STEPS.indexOf(nearestTravel(minutes)),
        0,
        TRAVEL_STEPS.length - 1,
        (step) => {
          minutes = TRAVEL_STEPS[step] ?? minutes;
          save();
        },
        (step) => durationText(TRAVEL_STEPS[step] ?? minutes),
      ),
      choices(
        [
          { value: true, label: text('path_known'), content: text('path_known') },
          { value: false, label: text('path_secret'), content: text('path_secret') },
        ],
        discovered,
        (value) => {
          discovered = value;
          save();
        },
      ),
      choices(
        [
          { value: false, label: text('path_seen'), content: text('path_seen') },
          { value: true, label: text('path_hidden'), content: text('path_hidden') },
        ],
        hidden,
        (value) => {
          hidden = value;
          save();
        },
      ),
      choices<PathGround | null>(
        [
          {
            value: null,
            label: text('path_ground_auto', { ground: text(`path_ground_${worked}`) }),
            content: text('path_ground_auto', { ground: text(`path_ground_${worked}`) }),
          },
          ...PATH_GROUNDS.map((each) => ({
            value: each,
            label: text(`path_ground_${each}`),
            content: text(`path_ground_${each}`),
          })),
        ],
        ground,
        (value) => {
          ground = value;
          save();
        },
      ),
      remove,
    ]);
    return row;
  });
}

function signLabel(sign: PlaceSign | 'none'): string {
  return sign === 'none' ? text('sign_none') : `${SIGN_ICONS[sign]} ${text(`sign_${sign}`)}`;
}

function sceneStarter(store: Store, place: Place): HTMLElement[] {
  const state = store.getState();
  const scene = sceneAt(state, place.id);
  if (!scene) {
    return [];
  }
  const start = textButton('text-button text-button--primary', text('scene_start_now'), () => {
    store.dispatch({ type: 'startScene', scene: scene.id });
    start.closest('.catalogue')?.remove();
  });
  start.disabled = state.sceneRun !== null;
  return [start];
}

export function openPlaceEditor(
  root: HTMLElement,
  store: Store,
  place: Place | null,
  tile: Tile,
): void {
  let draft: PlaceDraft = place ?? {
    name: '',
    kind: 'village',
    description: '',
    notes: '',
    discovered: false,
  };
  const panel = openPanel(
    root,
    text(place ? 'place_edit' : 'place_new'),
    () =>
      place
        ? store.dispatch({ type: 'savePlace', id: place.id, place: draft })
        : store.dispatch({ type: 'addPlace', tile, place: draft }),
    place
      ? { copies: 0, onDelete: () => store.dispatch({ type: 'deletePlace', id: place.id }) }
      : undefined,
  );
  const refresh = () =>
    panel.say(
      '',
      placeProblems(draft).map((problem) => problemText(problem)),
    );
  const change = (next: Partial<PlaceDraft>) => {
    draft = { ...draft, ...next };
    refresh();
  };
  const name = textInput(draft.name, LONGEST_WORLD_NAME, (value) => change({ name: value }));
  name.setAttribute('aria-label', text('field_name'));
  const description = textInput(
    draft.description,
    LONGEST_DESCRIPTION,
    (value) => change({ description: value }),
    true,
  );
  description.setAttribute('aria-label', text('field_description'));
  const notes = textInput(draft.notes, LONGEST_NOTES, (value) => change({ notes: value }), true);
  notes.setAttribute('aria-label', text('field_notes'));
  panel.body.append(
    field(text('field_name'), name),
    field(
      text('field_place_kind'),
      choices(
        PLACE_KINDS.map((kind) => ({
          value: kind,
          label: kindName(kind),
          content: kindName(kind),
        })),
        draft.kind,
        (kind) => change({ kind }),
      ),
    ),
    field(
      text('field_region'),
      choices(
        REGIONS.map((region) => ({
          value: region,
          label: regionName(region),
          content: regionName(region),
        })),
        regionOf(draft),
        (region) => change({ region }),
      ),
    ),
    field(text('field_description'), description),
    field(text('field_notes'), notes, text('notes_hint')),
    field(
      text('field_sign'),
      choices<PlaceSign | 'none'>(
        (['none', ...PLACE_SIGNS] as const).map((value) => ({
          value,
          label: signLabel(value),
          content: signLabel(value),
        })),
        draft.sign ?? 'none',
        (sign) => {
          const { sign: _, ...rest } = draft;
          draft = sign === 'none' ? rest : { ...rest, sign };
          refresh();
        },
      ),
      text('sign_hint'),
    ),
    field(
      text('field_discovered'),
      choices(
        [
          { value: true, label: text('choice_yes'), content: text('choice_yes') },
          { value: false, label: text('choice_no'), content: text('choice_no') },
        ],
        draft.discovered,
        (discovered) => change({ discovered }),
      ),
      text('discovered_hint'),
    ),
    ...(place
      ? [
          field(
            text('field_place_maps'),
            element('div', 'place__maps', [
              toggles(
                Object.values(store.getState().maps)
                  .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
                  .map((map) => ({
                    value: map.id,
                    label: map.name,
                    content: escapedHtml(map.name),
                  })),
                place.maps,
                (chosen) => {
                  const current = store.getState().places[place.id]?.maps ?? [];
                  for (const map of Object.keys(store.getState().maps)) {
                    const linked = chosen.includes(map);
                    if (current.includes(map) !== linked) {
                      store.dispatch({ type: 'linkPlaceMap', place: place.id, map, linked });
                    }
                  }
                },
              ),
              (() => {
                const style = styleName(placeStyle(store.getState(), place));
                const make = button('text-button', text('place_generate', { style }), () => {
                  const before = store.getState().places[place.id]?.maps.length ?? 0;
                  const reopen = () => {
                    const now = store.getState().places[place.id];
                    if (!now || now.maps.length <= before) {
                      return false;
                    }
                    make.closest('.catalogue')?.remove();
                    openPlaceEditor(
                      root,
                      store,
                      {
                        ...now,
                        name: draft.name,
                        kind: draft.kind,
                        description: draft.description,
                        notes: draft.notes,
                        discovered: draft.discovered,
                        sign: draft.sign,
                        region: regionOf(draft),
                      },
                      tile,
                    );
                    return true;
                  };
                  store.dispatch({
                    type: 'generatePlaceMap',
                    place: place.id,
                    seed: Math.floor(Math.random() * SEED_RANGE),
                  });
                  if (!reopen()) {
                    const stop = store.subscribe(() => {
                      if (reopen()) {
                        stop();
                      }
                    });
                  }
                });
                make.textContent = `+ ${text('place_generate', { style })}`;
                return make;
              })(),
            ]),
            text('place_maps_hint'),
          ),
          element('div', 'party__tools', [
            textButton('text-button', text('scene_edit'), () =>
              openSceneEditor(root, store, place),
            ),
            ...sceneStarter(store, place),
          ]),
          (() => {
            const move = textButton('text-button', text('party_move_here'), () => {
              if (placeProblems(draft).length === 0) {
                store.dispatch({ type: 'savePlace', id: place.id, place: draft });
              }
              store.dispatch({ type: 'placeParty', place: place.id });
              move.closest('.catalogue')?.remove();
            });
            return element('div', 'party__tools', [move]);
          })(),
          field(
            text('field_paths'),
            element('div', 'place__routes', pathRows(store, place)),
            text('paths_hint'),
          ),
        ]
      : []),
  );
  refresh();
  name.focus();
}

function placeChips(state: GameState, place: Place): HTMLElement[] {
  const facts = placeFacts(state, place);
  const chips = [
    ...(place.sign ? [signLabel(place.sign)] : []),
    ...(facts.completed ? [`✓ ${text('place_chip_done')}`] : []),
    ...(facts.unexplored ? [`🧭 ${text('place_chip_new')}`] : []),
    ...(facts.chests > 0 ? [`🎁 ${text('place_chip_chests', { value: facts.chests })}`] : []),
    ...(facts.books > 0 ? [`📖 ${text('place_chip_books', { value: facts.books })}`] : []),
    ...(facts.quests > 0 ? [`📜 ${text('place_chip_quests', { value: facts.quests })}`] : []),
    ...(facts.people > 0 ? [`👤 ${facts.people}`] : []),
    ...(facts.shops > 0 ? [`🛒 ${facts.shops}`] : []),
    ...facts.families.map((name) => `🐺 ${name}`),
  ];
  return chips.length > 0
    ? [
        element(
          'div',
          'place-chips',
          chips.map((words) => element('span', 'place-chip', [words])),
        ),
      ]
    : [];
}

export function placeCardKey(state: GameState, placeId: string): string {
  return JSON.stringify([
    state.journey.place,
    state.journey.waylaid ?? null,
    state.fight === null ? null : state.fight.exploring,
    state.places[placeId] ?? null,
  ]);
}

export function proposalArrived(before: GameState, now: GameState): boolean {
  const old = before.journey.proposal;
  const fresh = now.journey.proposal;
  return fresh !== undefined && (old === undefined || old.to !== fresh.to || old.by !== fresh.by);
}

export function openPlaceCard(
  root: HTMLElement,
  store: Store,
  given: Place,
  show: ShowMap = () => {},
): void {
  const overlay = element('div', 'catalogue');
  let stop = () => {};
  const close = () => {
    stop();
    overlay.remove();
  };
  const render = () => {
    const state = store.getState();
    const place = state.places[given.id] ?? given;
    overlay.replaceChildren(panelOf(state, place));
  };
  const panelOf = (state: GameState, place: Place): HTMLElement => {
    const closeIcon = closeButton(text('close'), close);
    const routes = routesOf(state, place)
      .filter(({ path }) => pathSeen(state, path))
      .map(({ path, target }) =>
        element('li', '', [
          text('path_line', { name: target.name, value: durationText(path.minutes) }),
        ]),
      );
    return element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [element('h2', '', [place.name]), closeIcon]),
      element('small', 'field__hint', [kindName(place.kind)]),
      ...placeChips(state, place),
      ...(place.description ? [element('p', '', [place.description])] : []),
      ...travelButton(store, place, close),
      ...(routes.length > 0
        ? [element('h3', '', [text('field_paths')]), element('ul', 'place__list', routes)]
        : []),
      ...(state.journey.place === place.id
        ? placeEntries(store, (map) => {
            close();
            show(map);
          })
        : []),
      ...(state.profile === 'master' && place.maps.length > 0
        ? [
            element('h3', '', [text('field_place_maps')]),
            ...(state.fight ? [element('p', 'field__hint', [text('place_explore_busy')])] : []),
            element(
              'div',
              'party__tools',
              place.maps.flatMap((id) => {
                const map = state.maps[id];
                if (!map) {
                  return [];
                }
                const open = button('text-button', map.name, () => {
                  close();
                  store.dispatch({ type: 'viewMap', map: id });
                });
                open.textContent = `🗺 ${map.name}`;
                const explore = textButton(
                  'text-button text-button--primary',
                  `🧭 ${text('place_explore', { name: map.name })}`,
                  () => {
                    close();
                    store.dispatch({
                      type: 'startFight',
                      map: id,
                      characters: voters(store.getState()),
                      monsters: [],
                      exploring: true,
                    });
                    show(id);
                  },
                );
                explore.disabled = state.fight !== null;
                if (explore.disabled) {
                  explore.title = text('place_explore_busy');
                }
                return state.journey.place === place.id ? [open] : [open, explore];
              }),
            ),
          ]
        : []),
    ]);
  };
  let shown = placeCardKey(store.getState(), given.id);
  let last = store.getState();
  render();
  stop = store.subscribe(() => {
    const before = last;
    last = store.getState();
    if (proposalArrived(before, last)) {
      close();
      return;
    }
    const now = placeCardKey(last, given.id);
    if (now !== shown) {
      shown = now;
      render();
    }
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
}
