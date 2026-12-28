import { text } from '../content/text/texts.ts';
import { plainWords } from '../core/gems/pieceFilter.ts';
import { LARGEST_SIDE, LONGEST_MAP_NAME, SMALLEST_SIDE } from '../core/map/battleMap.ts';
import type { Brush } from '../core/map/brush.ts';
import { readMapText } from '../core/map/mapText.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { field, stepper, textInput } from './formControls.ts';
import { problemText } from './problemText.ts';
import { sceneViewerButton } from './scenePreview.ts';
import { simulateButton } from './simulator.ts';

const LONGEST_MAP_TEXT = 200_000;
const STARTING_SIDE = 12;

function openMapCreator(root: HTMLElement, store: Store): void {
  let name = '';
  let width = STARTING_SIDE;
  let height = STARTING_SIDE;
  const panel = openPanel(root, text('new_map'), () =>
    store.dispatch({ type: 'createMap', name, width, height }),
  );
  const refresh = () =>
    panel.say('', name.trim().length === 0 ? [text('problem_name_missing')] : []);
  const nameInput = textInput('', LONGEST_MAP_NAME, (value) => {
    name = value;
    refresh();
  });
  nameInput.setAttribute('aria-label', text('field_name'));
  panel.body.append(
    field(text('field_name'), nameInput),
    element('div', 'steppers', [
      stepper(text('field_width'), width, SMALLEST_SIDE, LARGEST_SIDE, (value) => {
        width = value;
      }),
      stepper(text('field_height'), height, SMALLEST_SIDE, LARGEST_SIDE, (value) => {
        height = value;
      }),
    ]),
  );
  refresh();
  nameInput.focus();
}

function openMapImport(root: HTMLElement, store: Store): void {
  let written = '';
  const panel = openPanel(root, text('import_map_title'), () => {
    const read = readMapText(written);
    if (typeof read !== 'string') {
      store.dispatch({ type: 'importMap', text: read });
    }
  });
  const refresh = () => {
    const read = readMapText(written);
    panel.say('', typeof read === 'string' ? [problemText(read)] : []);
  };
  const area = textInput(
    '',
    LONGEST_MAP_TEXT,
    (value) => {
      written = value;
      refresh();
    },
    true,
  );
  area.classList.add('input--code');
  area.setAttribute('aria-label', text('import_map_title'));
  panel.body.append(field(text('import_map_title'), area, text('import_map_hint')));
  refresh();
  area.focus();
}

export function renderMapsPage(root: HTMLElement, store: Store, brush: Brush): HTMLElement[] {
  const state = store.getState();
  const placeOf = (map: string): string | undefined => {
    const own = Object.values(state.places).find((place) => place.maps.includes(map));
    if (own) {
      return own.name;
    }
    const door = Object.values(state.maps).find((each) =>
      each.exits.some((exit) => exit.to === map),
    );
    return door && door.id !== map
      ? Object.values(state.places).find((place) => place.maps.includes(door.id))?.name
      : undefined;
  };
  const entries = Object.values(state.maps)
    .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
    .map((map) => {
      const place = placeOf(map.id);
      const row = button('catalogue__entry', map.name, () =>
        store.dispatch({ type: 'viewMap', map: map.id }),
      );
      row.append(
        element('span', 'catalogue__text', [
          element('strong', '', [map.name]),
          element('small', '', [
            [
              ...(place && place !== map.name ? [`📍 ${place}`] : []),
              text('map_size', { width: map.width, height: map.height }),
              ...(map.road ? [`🛤 ${text('map_road')}`] : []),
              ...(map.roam ? [text('map_roam_label')] : []),
              ...(state.progress.wonMaps.includes(map.id) ? [text('map_won')] : []),
            ].join(' · '),
          ]),
        ]),
        element('span', 'catalogue__go', ['›']),
      );
      const simulate = simulateButton(root, store, map.id);
      const scenes = sceneViewerButton(root, store, brush, map.id);
      const tools = [simulate, scenes].filter((each) => each !== null);
      return {
        row: tools.length > 0 ? element('div', 'catalogue__row', [row, ...tools]) : row,
        words: plainWords(`${map.name} ${place ?? ''}`),
      };
    });
  const search = element('input', 'input');
  search.type = 'search';
  search.placeholder = text('maps_search');
  search.setAttribute('aria-label', text('maps_search'));
  search.addEventListener('input', () => {
    const wanted = plainWords(search.value);
    for (const { row, words } of entries) {
      row.hidden = wanted !== '' && !words.includes(wanted);
    }
  });
  return [
    element('div', 'book__tools', [
      textButton('text-button', `+ ${text('import_map')}`, () => openMapImport(root, store)),
      textButton('text-button', `+ ${text('new_map')}`, () => openMapCreator(root, store)),
    ]),
    ...(entries.length > 0 ? [search] : []),
    entries.length > 0
      ? element(
          'div',
          'catalogue__list',
          entries.map(({ row }) => row),
        )
      : element('p', 'field__hint', [text('maps_empty')]),
  ];
}
