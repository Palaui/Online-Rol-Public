import { type TextKey, text } from '../content/text/texts.ts';
import { clockText } from '../content/text/timeText.ts';
import { hungerShare, isHungry, mealEnds, mealOf } from '../core/food/hunger.ts';
import type { Brush, WorldMode } from '../core/map/brush.ts';
import type { GameState } from '../core/state/gameState.ts';
import { directs } from '../core/state/playMode.ts';
import type { Store } from '../core/state/store.ts';
import { LARGEST_REVEAL, partyTile } from '../core/world/places.ts';
import { MINUTES_PER_HOUR } from '../core/world/travelTime.ts';
import { WEATHER_ICONS, weatherToday, weatherTomorrow } from '../core/world/weather.ts';
import {
  LARGEST_BRUSH,
  LARGEST_WORLD_SIDE,
  readWorldText,
  WORLD_TERRAINS,
  type WorldTerrain,
  worldToText,
} from '../core/world/worldMap.ts';
import { copyButton } from './copyButton.ts';
import { element, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { choices, field, stepper, textInput } from './formControls.ts';
import { mapShower, placeEntries } from './placeEntries.ts';
import { problemText } from './problemText.ts';
import { restOptions } from './restButtons.ts';
import { menuItem, openSheet } from './sheetMenu.ts';

const TERRAIN_KEYS: Readonly<Record<WorldTerrain, TextKey>> = {
  sea: 'world_sea',
  plains: 'world_plains',
  forest: 'world_forest',
  hills: 'world_hills',
  mountains: 'world_mountains',
  desert: 'world_desert',
  snow: 'world_snow',
  swamp: 'world_swamp',
  lake: 'world_lake',
  fog: 'world_fog',
};

const SWATCHES: Readonly<Record<WorldTerrain, string>> = {
  sea: '#1d4a73',
  plains: '#8fae5c',
  forest: '#3f6e33',
  hills: '#8f9a58',
  mountains: '#857c6f',
  desert: '#dcc27d',
  snow: '#e5edf4',
  swamp: '#5f6c47',
  lake: '#3f86b8',
  fog: '#c9d1d9',
};

const GENERATED_RIVERS = 6;

const WORLD_MODES: readonly WorldMode[] = [
  'travel',
  'terrain',
  'rivers',
  'places',
  'paths',
  'reveal',
];

const MODE_KEYS: Readonly<Record<WorldMode, TextKey>> = {
  travel: 'world_mode_travel',
  terrain: 'world_mode_terrain',
  rivers: 'world_mode_rivers',
  places: 'world_mode_places',
  paths: 'world_mode_paths',
  reveal: 'world_mode_reveal',
};

const HINT_KEYS: Readonly<Record<WorldMode, TextKey>> = {
  travel: 'travel_hint',
  terrain: 'world_look_hint',
  rivers: 'rivers_hint',
  places: 'places_hint',
  paths: 'paths_first',
  reveal: 'reveal_hint',
};

function openWorldImport(root: HTMLElement, store: Store): void {
  let written = '';
  const panel = openPanel(root, text('world_import'), () => {
    const read = readWorldText(written);
    if (typeof read !== 'string') {
      store.dispatch({ type: 'importWorld', text: read });
    }
  });
  const refresh = () => {
    const read = readWorldText(written);
    panel.say(
      '',
      typeof read === 'string'
        ? [read === 'size_out_of_range' ? text('problem_world_size') : problemText(read)]
        : [],
    );
  };
  const area = textInput(
    '',
    LARGEST_WORLD_SIDE * (LARGEST_WORLD_SIDE + 8) + 200,
    (value) => {
      written = value;
      refresh();
    },
    true,
  );
  area.classList.add('input--code');
  area.setAttribute('aria-label', text('world_import'));
  panel.body.append(field(text('world_import'), area, text('world_import_hint')));
  refresh();
  area.focus();
}

function openWorldMenu(root: HTMLElement, store: Store, brush: Brush): void {
  const state = store.getState();
  const items: HTMLElement[] = [];
  let close = () => {};
  const pick = (run: () => void) => () => {
    close();
    run();
  };
  const show = mapShower(store, brush);
  if (directs(state)) {
    for (const entry of placeEntries(store, show).flatMap((group) => [...group.children])) {
      items.push(
        menuItem(
          entry.textContent ?? '',
          pick(() => (entry as HTMLButtonElement).click()),
        ),
      );
    }
    const rests = restOptions(store);
    for (const option of rests.options) {
      const item = menuItem(option.label, pick(option.run));
      item.disabled = option.blocked;
      items.push(item);
    }
    if (rests.note) {
      items.push(element('p', 'field__hint', [rests.note]));
    }
  }
  if (state.profile === 'master') {
    const { worldMode } = brush.get();
    for (const mode of WORLD_MODES.filter((each) => each !== 'travel')) {
      items.push(
        menuItem(
          text(MODE_KEYS[mode]),
          pick(() => brush.set({ worldMode: mode, pathStart: null })),
          worldMode === mode ? 'fight-menu__item--on' : '',
        ),
      );
    }
  }
  close = openSheet(root, text('world_menu'), [element('div', 'fight-menu', items)]);
}

function worldStrip(root: HTMLElement, store: Store, brush: Brush, title: string): HTMLElement {
  const state = store.getState();
  const menu = textButton('round-button fight-strip__menu', text('world_menu'), () =>
    openWorldMenu(root, store, brush),
  );
  menu.textContent = '⋯';
  const party = partyTile(state);
  const find = textButton(
    'round-button fight-strip__menu world-strip__find',
    text('world_find_party'),
    () => brush.set({ worldFocus: party }),
  );
  find.textContent = '⌖';
  const back = state.fight ? placeEntries(store, mapShower(store, brush)) : [];
  return element('div', 'map-toolbar world-strip', [
    element('div', 'fight-strip__row', [
      element('strong', 'world-strip__title', [title]),
      hungerMeter(state),
      ...(party ? [find] : []),
      ...(directs(state) || state.profile === 'master' ? [menu] : []),
    ]),
    ...back,
  ]);
}

export function hungerText(state: GameState): string {
  if (isHungry(state)) {
    return text('food_hungry');
  }
  const left = Math.max(0, mealEnds(mealOf(state)) - state.journey.time);
  return text('food_left', { hours: Math.ceil(left / MINUTES_PER_HOUR) });
}

function hungerMeter(state: GameState): HTMLElement {
  const fill = element('span', 'world-strip__food-fill');
  fill.style.width = `${Math.round((1 - hungerShare(state)) * 100)}%`;
  const meter = element(
    'span',
    `world-strip__food${isHungry(state) ? ' world-strip__food--hungry' : ''}`,
    [
      element('span', 'world-strip__food-icon', ['🍞']),
      element('span', 'world-strip__food-bar', [fill]),
    ],
  );
  meter.title = hungerText(state);
  meter.setAttribute('aria-label', hungerText(state));
  return meter;
}

export function renderWorldToolbar(root: HTMLElement, store: Store, brush: Brush): HTMLElement {
  const state = store.getState();
  const { world } = state;
  const isMaster = state.profile === 'master';
  const here = state.journey.place === null ? undefined : state.places[state.journey.place];
  const title = [
    world.name,
    clockText(state.journey.time),
    `${WEATHER_ICONS[weatherToday(state)]} ${text(`weather_${weatherToday(state)}`)}`,
    text('weather_tomorrow', { icon: WEATHER_ICONS[weatherTomorrow(state)] }),
    ...(here ? [text('journey_at', { name: here.name })] : []),
  ].join(' · ');
  const top = element('div', 'map-toolbar__top', [element('strong', 'map-toolbar__name', [title])]);
  const { worldTool, worldBrush, worldMode, pathStart, revealRadius } = brush.get();
  if (!isMaster || worldMode === 'travel') {
    return worldStrip(root, store, brush, title);
  }
  const modes = choices<WorldMode>(
    WORLD_MODES.map((mode) => ({
      value: mode,
      label: text(MODE_KEYS[mode]),
      content: text(MODE_KEYS[mode]),
    })),
    worldMode,
    (chosen) => brush.set({ worldMode: chosen, pathStart: null }),
  );
  if (worldMode !== 'terrain') {
    const start = pathStart === null ? undefined : state.places[pathStart];
    const hint =
      worldMode === 'paths'
        ? start
          ? text('paths_second', { name: start.name })
          : text('paths_first')
        : text(HINT_KEYS[worldMode]);
    return element('div', 'map-toolbar', [
      top,
      modes,
      ...(worldMode === 'rivers'
        ? [
            element('div', 'map-toolbar__actions', [
              textButton('text-button', text('rivers_generate'), () =>
                store.dispatch({ type: 'generateRivers', count: GENERATED_RIVERS }),
              ),
              textButton('text-button text-button--danger', text('rivers_clear'), () =>
                store.dispatch({ type: 'generateRivers', count: 0 }),
              ),
            ]),
          ]
        : []),
      ...(worldMode === 'reveal'
        ? [
            stepper(text('reveal_radius'), revealRadius, 1, LARGEST_REVEAL, (value) =>
              brush.set({ revealRadius: value }),
            ),
          ]
        : []),
      element('p', 'field__hint', [hint]),
    ]);
  }
  const tools = choices<WorldTerrain | 'look'>(
    [
      { value: 'look', label: text('world_look'), content: text('world_look') },
      ...WORLD_TERRAINS.map((terrain) => ({
        value: terrain as WorldTerrain | 'look',
        label: text(TERRAIN_KEYS[terrain]),
        content: `<span class="swatch" style="background:${SWATCHES[terrain]}"></span><span>${text(TERRAIN_KEYS[terrain])}</span>`,
      })),
    ],
    worldTool,
    (chosen) => brush.set({ worldTool: chosen }),
  );
  const copy = copyButton(root, () => worldToText(world));
  return element('div', 'map-toolbar', [
    top,
    modes,
    tools,
    ...(worldTool === 'look'
      ? []
      : [
          stepper(text('world_brush'), worldBrush, 1, LARGEST_BRUSH, (value) =>
            brush.set({ worldBrush: value }),
          ),
        ]),
    element('p', 'field__hint', [
      text(worldTool === 'look' ? 'world_look_hint' : 'world_paint_hint'),
    ]),
    element('div', 'map-toolbar__actions', [
      copy,
      textButton('text-button', text('world_import'), () => openWorldImport(root, store)),
    ]),
  ]);
}
