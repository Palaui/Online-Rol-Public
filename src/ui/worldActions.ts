import type { Tile } from '../core/map/battleMap.ts';
import type { Brush } from '../core/map/brush.ts';
import type { Store } from '../core/state/store.ts';
import { placeAt } from '../core/world/places.ts';
import { riverAt } from '../core/world/rivers.ts';
import { travelForCells } from '../core/world/travelTime.ts';
import { isLand, worldTerrainAt } from '../core/world/worldMap.ts';
import { mapShower } from './placeEntries.ts';
import { openPlaceCard, openPlaceEditor } from './placePanels.ts';

export function worldTapHandler(
  root: HTMLElement,
  store: Store,
  brush: Brush,
): (tile: Tile) => void {
  return (tile) => {
    const state = store.getState();
    const place = placeAt(state, tile);
    const { worldMode, pathStart, revealRadius } = brush.get();
    if (state.profile !== 'master') {
      if (place?.discovered) {
        openPlaceCard(root, store, place, mapShower(store, brush));
      }
      return;
    }
    switch (worldMode) {
      case 'travel': {
        if (place) {
          openPlaceCard(root, store, place, mapShower(store, brush));
        }
        return;
      }
      case 'terrain':
        if (place) {
          openPlaceCard(root, store, place);
        }
        return;
      case 'rivers': {
        const river = riverAt(state.world, tile);
        if (river) {
          store.dispatch({ type: 'deleteRiver', id: river.id });
        } else {
          store.dispatch({ type: 'addRiver', tile });
        }
        return;
      }
      case 'places':
        if (place || isLand(worldTerrainAt(state.world, tile))) {
          openPlaceEditor(root, store, place ?? null, tile);
        }
        return;
      case 'paths': {
        if (!place) {
          brush.set({ pathStart: null });
          return;
        }
        const start = pathStart === null ? undefined : state.places[pathStart];
        if (!start || start.id === place.id) {
          brush.set({ pathStart: place.id });
          return;
        }
        const span = Math.hypot(start.tile.x - tile.x, start.tile.y - tile.y);
        store.dispatch({
          type: 'addPath',
          from: start.id,
          to: place.id,
          minutes: travelForCells(span),
        });
        brush.set({ pathStart: null });
        return;
      }
      case 'reveal':
        store.dispatch({ type: 'revealZone', centre: tile, radius: revealRadius });
        return;
    }
  };
}
