import {
  type CatalogueEntry,
  DECOR_CATALOGUE,
  DECOR_GROUPS,
  decorEntry,
  decorSize,
} from '../content/decorCatalogue.ts';
import { DECOR_SETS, placedSet, SCATTER_SETS, scattered } from '../content/decorSets.ts';
import { type TextKey, text } from '../content/text/texts.ts';
import type { BattleMap } from '../core/map/battleMap.ts';
import type { Brush } from '../core/map/brush.ts';
import {
  DECOR_LAYERS,
  type DecorLayer,
  type DecorPiece,
  decorIdBase,
  decorOf,
  HUE_STEP,
  LARGEST_DECOR_SCALE,
  nextDecorId,
  SMALLEST_DECOR_SCALE,
  withHue,
} from '../core/map/decor.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { choices, field, selectList, stepper } from './formControls.ts';

const MOST_SHOWN = 60;
const SCATTER_STEP = 0.8;
const SCATTER_COUNT = 3;
const SCATTER_REACH = 0.9;
const SNAP = 0.25;
const TURN = 15;
const GROW = 1.15;
const FLOOR_WORDS =
  /rug|carpet|mat\b|dirt|scuff|splatter|puddle|track|crumb|ribbon|soil|path|stain|blood|web/i;
const OVER_WORDS = /tree|canopy|treetop|roof|chandelier|banner/i;

function layerFor(entry: CatalogueEntry): DecorLayer {
  if (entry.group === 'grime' || FLOOR_WORDS.test(entry.name)) {
    return 'floor';
  }
  return OVER_WORDS.test(entry.name) ? 'over' : 'object';
}

function snapped(value: number, snap: boolean): number {
  return snap ? Math.round(value / SNAP) * SNAP : Math.round(value * 100) / 100;
}

function decorAt(map: BattleMap, x: number, y: number): DecorPiece | undefined {
  return [...decorOf(map)].reverse().find((piece) => {
    const { w, h } = decorSize(piece);
    const turn = (-piece.angle * Math.PI) / 180;
    const dx = x - piece.centreX;
    const dy = y - piece.centreY;
    const localX = dx * Math.cos(turn) - dy * Math.sin(turn);
    const localY = dx * Math.sin(turn) + dy * Math.cos(turn);
    return Math.abs(localX) <= Math.max(w, 0.4) / 2 && Math.abs(localY) <= Math.max(h, 0.4) / 2;
  });
}

export function decorEditHandler(store: Store, brush: Brush) {
  let grab: { readonly id: string; readonly dx: number; readonly dy: number } | null = null;
  let lastScatter: { readonly x: number; readonly y: number } | null = null;
  return (map: BattleMap, point: { readonly x: number; readonly y: number }, isFirst: boolean) => {
    const { decorPiece, decorSnap, decorSet, decorScatter } = brush.get();
    const set = DECOR_SETS.find((each) => each.id === decorSet);
    if (set) {
      if (isFirst) {
        const pieces = placedSet(
          set,
          snapped(point.x, decorSnap),
          snapped(point.y, decorSnap),
          decorIdBase(map),
        );
        store.dispatch({ type: 'addDecor', map: map.id, decor: pieces });
      }
      return;
    }
    const scatter = SCATTER_SETS.find((each) => each.id === decorScatter);
    if (scatter) {
      if (
        !isFirst &&
        lastScatter &&
        Math.hypot(point.x - lastScatter.x, point.y - lastScatter.y) < SCATTER_STEP
      ) {
        return;
      }
      lastScatter = point;
      const pieces = scattered(
        scatter,
        point.x,
        point.y,
        decorIdBase(map),
        Math.random,
        SCATTER_COUNT,
        SCATTER_REACH,
      );
      if (pieces.length > 0) {
        store.dispatch({ type: 'addDecor', map: map.id, decor: pieces });
      }
      return;
    }
    if (isFirst) {
      const hit = decorAt(map, point.x, point.y);
      if (hit && !decorPiece) {
        grab = { id: hit.id, dx: point.x - hit.centreX, dy: point.y - hit.centreY };
        brush.set({ decorSelected: hit.id });
        return;
      }
      const entry = decorPiece ? decorEntry(decorPiece) : undefined;
      if (!entry) {
        grab = null;
        brush.set({ decorSelected: null });
        return;
      }
      const placed: DecorPiece = {
        id: nextDecorId(map),
        piece: entry.key,
        centreX: snapped(point.x, decorSnap),
        centreY: snapped(point.y, decorSnap),
        angle: 0,
        scale: 1,
        flip: false,
        layer: layerFor(entry),
      };
      store.dispatch({ type: 'saveDecor', map: map.id, decor: placed });
      brush.set({ decorSelected: placed.id });
      grab = { id: placed.id, dx: 0, dy: 0 };
      return;
    }
    const held = grab && decorOf(map).find((each) => each.id === grab?.id);
    if (!grab || !held) {
      return;
    }
    const x = snapped(point.x - grab.dx, decorSnap);
    const y = snapped(point.y - grab.dy, decorSnap);
    if (x !== held.centreX || y !== held.centreY) {
      store.dispatch({
        type: 'saveDecor',
        map: map.id,
        decor: { ...held, centreX: x, centreY: y },
      });
    }
  };
}

function searchBox(value: string, onSearch: (value: string) => void): HTMLInputElement {
  const input = element('input', 'input');
  input.value = value;
  input.placeholder = text('decor_search');
  input.addEventListener('change', () => onSearch(input.value.trim()));
  return input;
}

function thumbnail(entry: CatalogueEntry, chosen: boolean, onPick: () => void): HTMLElement {
  const choice = button('decor-thumb', entry.name, onPick);
  const picture = element('img', 'decor-thumb__img');
  picture.src = `art/2mt/decor/${entry.key}.webp`;
  picture.alt = '';
  picture.loading = 'lazy';
  choice.append(picture);
  choice.setAttribute('aria-pressed', String(chosen));
  choice.title = `${entry.name} · ${entry.w}×${entry.h}`;
  return choice;
}

function selectedControls(
  store: Store,
  brush: Brush,
  map: BattleMap,
  piece: DecorPiece,
): HTMLElement {
  const save = (change: Partial<DecorPiece>) =>
    store.dispatch({ type: 'saveDecor', map: map.id, decor: { ...piece, ...change } });
  const turn = (by: number) =>
    save({ angle: ((((piece.angle + by + 180) % 360) + 360) % 360) - 180 });
  const size = (by: number) =>
    save({
      scale:
        Math.round(
          Math.min(LARGEST_DECOR_SCALE, Math.max(SMALLEST_DECOR_SCALE, piece.scale * by)) * 100,
        ) / 100,
    });
  const row = element('div', 'decor-tools__row', [
    textButton('text-button', '⟲', () => turn(-TURN)),
    textButton('text-button', '⟳', () => turn(TURN)),
    textButton('text-button', '↻ 90°', () => turn(90)),
    textButton('text-button', '−', () => size(1 / GROW)),
    textButton('text-button', '+', () => size(GROW)),
    textButton('text-button', text('decor_flip'), () => save({ flip: !piece.flip })),
    textButton('text-button', text('decor_down'), () =>
      store.dispatch({ type: 'stackDecor', map: map.id, decor: piece.id, up: false }),
    ),
    textButton('text-button', text('decor_up'), () =>
      store.dispatch({ type: 'stackDecor', map: map.id, decor: piece.id, up: true }),
    ),
    textButton('text-button', text('decor_copy'), () => {
      const copy = {
        ...piece,
        id: nextDecorId(map),
        centreX: piece.centreX + 0.5,
        centreY: piece.centreY + 0.5,
      };
      store.dispatch({ type: 'saveDecor', map: map.id, decor: copy });
      brush.set({ decorSelected: copy.id });
    }),
    textButton('text-button text-button--danger', text('decor_remove'), () => {
      store.dispatch({ type: 'removeDecor', map: map.id, decor: piece.id });
      brush.set({ decorSelected: null });
    }),
    textButton('text-button', text('decor_done'), () => brush.set({ decorSelected: null })),
  ]);
  const layer = choices<DecorLayer>(
    DECOR_LAYERS.map((each) => ({
      value: each,
      label: text(`decor_layer_${each}` as TextKey),
      content: text(`decor_layer_${each}` as TextKey),
    })),
    piece.layer,
    (chosen) => save({ layer: chosen }),
  );
  const name = decorEntry(piece.piece)?.name ?? piece.piece;
  return element('div', 'decor-tools__selected', [
    element('p', 'field__hint', [
      text('decor_selected', { name, scale: Math.round(piece.scale * 100), angle: piece.angle }),
    ]),
    row,
    stepper(
      text('decor_hue'),
      (piece.hue ?? 0) / HUE_STEP,
      0,
      360 / HUE_STEP - 1,
      (step) =>
        store.dispatch({ type: 'saveDecor', map: map.id, decor: withHue(piece, step * HUE_STEP) }),
      (step) => (step === 0 ? text('decor_hue_none') : `${step * HUE_STEP}°`),
    ),
    field(text('decor_layer'), layer),
  ]);
}

export function decorToolbar(store: Store, brush: Brush, map: BattleMap): HTMLElement[] {
  const { decorPiece, decorSelected, decorGroup, decorSearch, decorSnap, decorSet, decorScatter } =
    brush.get();
  const words = decorSearch.toLowerCase();
  const shown = DECOR_CATALOGUE.filter((entry) =>
    words ? entry.name.toLowerCase().includes(words) : entry.group === decorGroup,
  ).slice(0, MOST_SHOWN);
  const group = selectList(
    text('decor_group'),
    DECOR_GROUPS.map((each) => ({ value: each, label: text(`decor_group_${each}` as TextKey) })),
    decorGroup,
    (chosen) => brush.set({ decorGroup: chosen, decorSearch: '' }),
  );
  const grid = element(
    'div',
    'decor-tools__grid',
    shown.map((entry) =>
      thumbnail(entry, entry.key === decorPiece, () =>
        brush.set({
          decorPiece: entry.key === decorPiece ? null : entry.key,
          decorSet: null,
          decorScatter: null,
          decorSelected: null,
        }),
      ),
    ),
  );
  const snap = textButton(
    'text-button',
    decorSnap ? text('decor_snap_on') : text('decor_snap_off'),
    () => brush.set({ decorSnap: !decorSnap }),
  );
  const selected = decorOf(map).find((each) => each.id === decorSelected);
  return [
    element('p', 'field__hint', [
      text(
        decorSet
          ? 'decor_hint_set'
          : decorScatter
            ? 'decor_hint_scatter'
            : decorPiece
              ? 'decor_hint_place'
              : 'decor_hint_pick',
      ),
    ]),
    field(
      text('decor_sets'),
      choices<string>(
        [
          { value: '', label: text('decor_none'), content: text('decor_none') },
          ...DECOR_SETS.map((each) => ({
            value: each.id,
            label: text(`decor_set_${each.id}` as TextKey),
            content: text(`decor_set_${each.id}` as TextKey),
          })),
        ],
        decorSet ?? '',
        (chosen) =>
          brush.set({
            decorSet: chosen === '' ? null : chosen,
            decorScatter: null,
            decorPiece: null,
            decorSelected: null,
          }),
      ),
    ),
    field(
      text('decor_scatter'),
      choices<string>(
        [
          { value: '', label: text('decor_none'), content: text('decor_none') },
          ...SCATTER_SETS.map((each) => ({
            value: each.id,
            label: text(`decor_scatter_${each.id}` as TextKey),
            content: text(`decor_scatter_${each.id}` as TextKey),
          })),
        ],
        decorScatter ?? '',
        (chosen) =>
          brush.set({
            decorScatter: chosen === '' ? null : chosen,
            decorSet: null,
            decorPiece: null,
            decorSelected: null,
          }),
      ),
    ),
    field(text('decor_group'), group),
    field(
      text('decor_search'),
      searchBox(decorSearch, (value) => brush.set({ decorSearch: value })),
    ),
    snap,
    grid,
    ...(selected ? [selectedControls(store, brush, map, selected)] : []),
  ];
}
