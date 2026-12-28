import { type TextKey, text } from '../content/text/texts.ts';
import {
  type BattleMap,
  DISARM_WAYS,
  type DisarmWay,
  LARGEST_SIDE,
  LONGEST_MAP_NAME,
  MAP_STYLES,
  type MapBelow,
  type MapStyle,
  TERRAINS,
  type Terrain,
  TRAP_KINDS,
  type TrapKind,
} from '../core/map/battleMap.ts';
import {
  type Brush,
  type BrushTool,
  LARGEST_MEASURE_MOVEMENT,
  type SecretTool,
} from '../core/map/brush.ts';
import { FLOOR_MATERIALS, type FloorMaterial } from '../core/map/floors.ts';
import { mapToText } from '../core/map/mapText.ts';
import { PROP_KINDS, type PropKind } from '../core/map/props.ts';
import {
  MOST_REST_DAYS,
  MOST_WEIGHT,
  NEW_ROAD,
  ROAD_KINDS,
  type RoadEncounter,
  type RoadKind,
} from '../core/map/roadEncounter.ts';
import {
  HIGHEST_SECRET_DIFFICULTY,
  LARGEST_DROP_SIZE,
  LARGEST_SECRET_DAMAGE,
  LOWEST_SECRET_DIFFICULTY,
} from '../core/map/secrets.ts';
import { fightsOn } from '../core/state/roam.ts';
import type { Store } from '../core/state/store.ts';
import { DAY_PARTS, type DayPart } from '../core/world/sun.ts';
import { VEIN_HOME } from '../core/world/vein.ts';
import { chestState, openChestPanel } from './chestPanel.ts';
import { copyButton } from './copyButton.ts';
import { decorToolbar } from './decorTools.ts';
import { element, escapedHtml, textButton } from './dom.ts';
import { openFightStart } from './fightStart.ts';
import { choices, field, selectList, stepper, textInput } from './formControls.ts';
import { styleName } from './mapStyleNames.ts';
import { openMarkEditor } from './markEditor.ts';
import { renderPersonEditor } from './personEditor.ts';
import { photoButton } from './photoMode.ts';
import { renderVendorEditor } from './vendorEditor.ts';

const TERRAIN_KEYS: Readonly<Record<Terrain, TextKey>> = {
  floor: 'terrain_floor',
  wall: 'terrain_wall',
  water: 'terrain_water',
  difficult: 'terrain_difficult',
  door: 'terrain_door',
};

const TERRAIN_SWATCHES: Readonly<Record<Terrain, string>> = {
  floor: '#4a5368',
  wall: '#1b1e29',
  water: '#2f6db5',
  difficult: '#6e5a39',
  door: '#a8743c',
};

function backButton(store: Store): HTMLElement {
  const back = textButton('text-button map-toolbar__back', text('map_back'), () =>
    store.dispatch({ type: 'viewMap', map: null }),
  );
  back.setAttribute('aria-label', text('map_back'));
  back.replaceChildren(
    element('span', 'map-toolbar__back-arrow', ['←']),
    element('span', 'map-toolbar__back-label', [text('map_back_label')]),
  );
  return back;
}

export function renderMapToolbar(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  map: BattleMap,
): HTMLElement {
  const { tool, movement, foeTemplate, secretTool, secretDifficulty, secretDamage, secretSize } =
    brush.get();
  const monsters = Object.values(store.getState().monsters).sort(
    (a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca'),
  );
  const tools = choices<BrushTool>(
    [
      { value: 'measure', label: text('tool_measure'), content: text('tool_measure') },
      { value: 'foes', label: text('tool_foes'), content: text('tool_foes') },
      { value: 'vendors', label: text('tool_vendors'), content: text('tool_vendors') },
      { value: 'people', label: text('tool_people'), content: text('tool_people') },
      { value: 'exits', label: text('tool_exits'), content: text('tool_exits') },
      { value: 'secrets', label: text('tool_secrets'), content: text('tool_secrets') },
      { value: 'props', label: text('tool_props'), content: text('tool_props') },
      { value: 'decor', label: text('tool_decor'), content: text('tool_decor') },
      { value: 'floors', label: text('tool_floors'), content: text('tool_floors') },
      ...TERRAINS.map((terrain) => ({
        value: terrain as BrushTool,
        label: text(TERRAIN_KEYS[terrain]),
        content: `<span class="swatch" style="background:${TERRAIN_SWATCHES[terrain]}"></span><span>${text(TERRAIN_KEYS[terrain])}</span>`,
      })),
    ],
    tool,
    (chosen) => brush.set({ tool: chosen, origin: null }),
  );
  const nameInput = textInput(map.name, LONGEST_MAP_NAME, () => undefined);
  nameInput.addEventListener('change', () => {
    if (nameInput.value.trim() !== map.name) {
      store.dispatch({ type: 'renameMap', map: map.id, name: nameInput.value });
    }
  });
  const name = field(text('map_name'), nameInput, text('map_name_hint'));
  const style = field(
    text('map_style'),
    selectList(
      text('map_style'),
      MAP_STYLES.map((each) => ({ value: each, label: styleName(each) })),
      map.style,
      (chosen) => store.dispatch({ type: 'styleMap', map: map.id, style: chosen as MapStyle }),
    ),
  );
  const roam = field(
    text('map_roam'),
    textButton('text-button', `${map.roam ? '☑' : '☐'} ${text('map_roam_label')}`, () =>
      store.dispatch({ type: 'roamMap', map: map.id, roam: !map.roam }),
    ),
    text('map_roam_hint'),
  );
  const shelter = field(
    text('map_sheltered'),
    textButton('text-button', `${map.sheltered ? '☑' : '☐'} ${text('map_sheltered_label')}`, () =>
      store.dispatch({ type: 'shelterMap', map: map.id, sheltered: !map.sheltered }),
    ),
    text('map_sheltered_hint'),
  );
  const setRoad = (road: RoadEncounter | null) =>
    store.dispatch({ type: 'roadMap', map: map.id, road });
  const road = map.road;
  const roadFields = [
    field(
      text('map_road'),
      textButton('text-button', `${road ? '☑' : '☐'} ${text('map_road_label')}`, () =>
        setRoad(road ? null : NEW_ROAD),
      ),
      text('map_road_hint'),
    ),
    ...(road
      ? [
          field(
            text('map_road_when'),
            selectList(
              text('map_road_when'),
              DAY_PARTS.map((each) => ({ value: each, label: text(`map_road_when_${each}`) })),
              road.when,
              (chosen) => setRoad({ ...road, when: chosen as DayPart }),
            ),
          ),
          field(
            text('map_road_roads'),
            selectList(
              text('map_road_roads'),
              ROAD_KINDS.map((each) => ({ value: each, label: text(`map_road_roads_${each}`) })),
              road.roads,
              (chosen) => setRoad({ ...road, roads: chosen as RoadKind }),
            ),
          ),
          stepper(text('map_road_weight'), road.weight, 1, MOST_WEIGHT, (value) =>
            setRoad({ ...road, weight: value }),
          ),
          stepper(text('map_road_rest'), road.restDays, 0, MOST_REST_DAYS, (value) =>
            setRoad({ ...road, restDays: value }),
          ),
        ]
      : []),
  ];
  const below = map.below;
  const others = Object.values(store.getState().maps).filter((each) => each.id !== map.id);
  const setBelow = (next: MapBelow | null) =>
    store.dispatch({ type: 'setBelow', map: map.id, below: next });
  const floorBelow = field(
    text('map_below'),
    selectList(
      text('map_below'),
      [
        { value: '', label: text('map_below_none') },
        ...others.map((each) => ({ value: each.id, label: each.name })),
      ],
      below?.map ?? '',
      (chosen) =>
        setBelow(chosen === '' ? null : { map: chosen, x: below?.x ?? 0, y: below?.y ?? 0 }),
    ),
    text('map_below_hint'),
  );
  const belowPlace = below
    ? [
        stepper(text('map_below_x'), below.x, 0, LARGEST_SIDE, (value) =>
          setBelow({ ...below, x: value }),
        ),
        stepper(text('map_below_y'), below.y, 0, LARGEST_SIDE, (value) =>
          setBelow({ ...below, y: value }),
        ),
      ]
    : [];
  const copy = copyButton(root, () => mapToText(map));
  const remove = textButton('text-button text-button--danger', text('map_delete'), () => {
    if (remove.dataset.sure === 'yes') {
      store.dispatch({ type: 'deleteMap', map: map.id });
      return;
    }
    remove.dataset.sure = 'yes';
    remove.textContent = `${text('map_delete')}?`;
  });
  const measure =
    tool === 'measure'
      ? [
          stepper(text('measure_movement'), movement, 1, LARGEST_MEASURE_MOVEMENT, (value) =>
            brush.set({ movement: value }),
          ),
        ]
      : [];
  const foeChoices =
    tool === 'foes'
      ? [
          choices<string>(
            [
              { value: '', label: text('foes_remove'), content: text('foes_remove') },
              ...monsters.map((monster) => ({
                value: monster.id,
                label: monster.name,
                content: escapedHtml(monster.name),
              })),
            ],
            foeTemplate ?? '',
            (chosen) => brush.set({ foeTemplate: chosen === '' ? null : chosen }),
          ),
          stepper(
            text('foes_hidden'),
            brush.get().foeHidden,
            0,
            HIGHEST_SECRET_DIFFICULTY,
            (value) => brush.set({ foeHidden: value }),
          ),
          element('p', 'field__hint', [text('foes_hidden_hint')]),
        ]
      : [];
  const propChoices =
    tool === 'props'
      ? [
          choices<string>(
            [
              { value: '', label: text('props_remove'), content: text('props_remove') },
              ...PROP_KINDS.map((kind) => ({
                value: kind,
                label: text(`prop_${kind}`),
                content: text(`prop_${kind}`),
              })),
            ],
            brush.get().prop ?? '',
            (chosen) => brush.set({ prop: chosen === '' ? null : (chosen as PropKind) }),
          ),
        ]
      : [];
  const chosenVendor = map.vendors.find((each) => each.id === brush.get().vendor);
  const vendorEditor =
    tool === 'vendors' && chosenVendor
      ? [renderVendorEditor(store, map, chosenVendor, () => brush.set({ vendor: null }))]
      : [];
  const chosenPerson = map.people.find((each) => each.id === brush.get().person);
  const personEditor =
    tool === 'people' && chosenPerson
      ? [renderPersonEditor(store, map, chosenPerson, () => brush.set({ person: null }))]
      : [];
  const chosenExit = map.exits.find((each) => each.id === brush.get().exit);
  const exitEditor =
    tool === 'exits' && chosenExit
      ? [
          field(
            text('exit_vein'),
            textButton(
              'text-button',
              `${chosenExit.vein ? '☑' : '☐'} ${text('exit_vein_label')}`,
              () =>
                store.dispatch({
                  type: 'veinExit',
                  map: map.id,
                  exit: chosenExit.id,
                  vein: !chosenExit.vein,
                }),
            ),
            text(map.id === VEIN_HOME ? 'exit_vein_home_hint' : 'exit_vein_hint'),
          ),
          field(
            text('exit_to'),
            selectList(
              text('exit_to'),
              [
                { value: '', label: text('exit_nowhere') },
                ...Object.values(store.getState().maps)
                  .filter((each) => each.id !== map.id)
                  .map((each) => ({ value: each.id, label: each.name })),
              ],
              chosenExit.to ?? '',
              (chosen) =>
                store.dispatch({
                  type: 'linkExit',
                  map: map.id,
                  exit: chosenExit.id,
                  to: chosen === '' ? null : chosen,
                }),
            ),
          ),
          stepper(
            text('exit_hidden'),
            chosenExit.hidden ?? 0,
            0,
            HIGHEST_SECRET_DIFFICULTY,
            (value) =>
              store.dispatch({
                type: 'hideExit',
                map: map.id,
                exit: chosenExit.id,
                difficulty: value,
              }),
          ),
          element('p', 'field__hint', [text('exit_hidden_hint')]),
          element('div', 'map-toolbar__actions', [
            textButton('text-button text-button--danger', text('exit_remove'), () => {
              brush.set({ exit: null });
              store.dispatch({ type: 'removeExit', map: map.id, exit: chosenExit.id });
            }),
          ]),
        ]
      : [];
  const chestList =
    tool === 'secrets' && secretTool === 'chest'
      ? map.secrets
          .filter((secret) => secret.kind === 'chest')
          .map((chest, index) =>
            element('div', 'map-toolbar__actions', [
              element('span', '', [
                `${text('secret_chest')} ${index + 1} · ${chestState(map, chest)} · ${chest.contents.length}`,
              ]),
              textButton('text-button', text('vendor_edit'), () =>
                openChestPanel(root, store, map.id, chest.id),
              ),
            ]),
          )
      : [];
  const markList =
    tool === 'secrets' && (secretTool === 'mark' || secretTool === 'book')
      ? map.secrets
          .filter((secret) => secret.kind === secretTool)
          .map((mark, index) =>
            element('div', 'map-toolbar__actions', [
              element('span', '', [
                `${text(`secret_${secretTool}`)} ${index + 1} · ${mark.text ? mark.text.slice(0, 24) : text('mark_blank')}`,
              ]),
              textButton('text-button', text('vendor_edit'), () =>
                openMarkEditor(root, store, map.id, mark.id),
              ),
            ]),
          )
      : [];
  const secretChoices =
    tool === 'secrets'
      ? [
          choices<SecretTool>(
            (
              [
                'door',
                'lever',
                'hanging',
                'trap',
                'chest',
                'mark',
                'book',
                'link',
                'reveal',
                'remove',
              ] as const
            ).map((value) => ({
              value,
              label: text(`secret_${value}`),
              content: text(`secret_${value}`),
            })),
            secretTool,
            (chosen) => brush.set({ secretTool: chosen, linking: null }),
          ),
          stepper(
            text('secret_difficulty'),
            secretDifficulty,
            LOWEST_SECRET_DIFFICULTY,
            HIGHEST_SECRET_DIFFICULTY,
            (value) => brush.set({ secretDifficulty: value }),
          ),
          ...(secretTool === 'hanging' || secretTool === 'trap'
            ? [
                stepper(text('secret_damage'), secretDamage, 0, LARGEST_SECRET_DAMAGE, (value) =>
                  brush.set({ secretDamage: value }),
                ),
              ]
            : []),
          ...(secretTool === 'trap'
            ? [
                choices<TrapKind>(
                  TRAP_KINDS.map((value) => ({
                    value,
                    label: text(`trap_${value}`),
                    content: text(`trap_${value}`),
                  })),
                  brush.get().trapKind,
                  (chosen) => brush.set({ trapKind: chosen }),
                ),
                choices<DisarmWay>(
                  DISARM_WAYS.map((value) => ({
                    value,
                    label: text(`disarm_${value}`),
                    content: text(`disarm_${value}`),
                  })),
                  brush.get().trapDisarm,
                  (chosen) => brush.set({ trapDisarm: chosen }),
                ),
                ...(brush.get().trapKind === 'plate'
                  ? [
                      choices<boolean>(
                        [false, true].map((value) => ({
                          value,
                          label: text(value ? 'trap_hold_on' : 'trap_hold_off'),
                          content: text(value ? 'trap_hold_on' : 'trap_hold_off'),
                        })),
                        brush.get().trapHold,
                        (chosen) => brush.set({ trapHold: chosen }),
                      ),
                    ]
                  : []),
              ]
            : []),
          ...(secretTool === 'hanging'
            ? [
                stepper(text('secret_size'), secretSize, 0, LARGEST_DROP_SIZE, (value) =>
                  brush.set({ secretSize: value }),
                ),
              ]
            : []),
        ]
      : [];
  const hint =
    tool === 'measure'
      ? 'measure_hint'
      : tool === 'foes'
        ? 'foes_hint'
        : tool === 'vendors'
          ? 'vendors_hint'
          : tool === 'people'
            ? 'people_hint'
            : tool === 'exits'
              ? 'exits_hint'
              : tool === 'secrets'
                ? (`secrets_hint_${secretTool}` as const)
                : tool === 'props'
                  ? 'props_hint'
                  : 'paint_hint';
  const { editorFolded } = brush.get();
  const fold = textButton(
    'text-button map-toolbar__fold',
    text(editorFolded ? 'editor_unfold' : 'editor_fold'),
    () => brush.set({ editorFolded: !editorFolded, origin: null }),
  );
  fold.setAttribute('aria-expanded', String(!editorFolded));
  const top = element('div', 'map-toolbar__top', [
    backButton(store),
    element('strong', 'map-toolbar__name', [
      `${map.name} · ${text('map_size', { width: map.width, height: map.height })}`,
    ]),
    photoButton(brush),
    fold,
  ]);
  const running = store.getState().fight;
  const begin = running
    ? element('div', 'map-toolbar__actions', [
        element('span', 'field__hint', [
          text(running.exploring ? 'map_busy_exploring' : 'map_busy_fighting'),
        ]),
        textButton('text-button text-button--primary', text('map_busy_go'), () =>
          store.dispatch({ type: 'viewMap', map: running.map }),
        ),
      ])
    : element('div', 'map-toolbar__actions', [
        textButton('text-button', text('explore_start'), () =>
          store.dispatch({
            type: 'startFight',
            map: map.id,
            characters: Object.keys(store.getState().characters),
            monsters: [],
            exploring: true,
          }),
        ),
        ...(fightsOn(store.getState(), map.id)
          ? [
              textButton('text-button text-button--primary', text('fight_start'), () =>
                openFightStart(root, store, map.id),
              ),
            ]
          : []),
      ]);
  if (editorFolded) {
    return element('div', 'map-toolbar map-toolbar--viewing', [
      top,
      element('p', 'field__hint', [text('map_view_hint')]),
      begin,
    ]);
  }
  return element(
    'div',
    tool === 'decor' || tool === 'floors' ? 'map-toolbar map-toolbar--decor' : 'map-toolbar',
    [
      top,
      tools,
      ...measure,
      ...foeChoices,
      ...propChoices,
      ...(tool === 'decor' ? decorToolbar(store, brush, map) : []),
      ...(tool === 'floors'
        ? [
            choices<FloorMaterial>(
              FLOOR_MATERIALS.map((material) => ({
                value: material,
                label: text(`floor_${material}` as TextKey),
                content: text(`floor_${material}` as TextKey),
              })),
              brush.get().floorMaterial,
              (chosen) => brush.set({ floorMaterial: chosen }),
            ),
            element('p', 'field__hint', [text('floors_hint')]),
          ]
        : []),
      ...vendorEditor,
      ...personEditor,
      ...exitEditor,
      ...secretChoices,
      ...chestList,
      ...markList,
      element('p', 'field__hint', [text(hint)]),
      name,
      style,
      roam,
      shelter,
      ...roadFields,
      floorBelow,
      ...belowPlace,
      element('div', 'map-toolbar__actions', [
        copy,
        ...(map.explored?.includes('1')
          ? [
              textButton('text-button', text('map_forget'), () =>
                store.dispatch({ type: 'forgetMap', map: map.id }),
              ),
            ]
          : []),
        remove,
      ]),
      begin,
    ],
  );
}
