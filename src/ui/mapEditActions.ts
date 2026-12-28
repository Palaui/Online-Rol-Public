import { text } from '../content/text/texts.ts';
import { type BattleMap, type Terrain, type Tile, terrainAt } from '../core/map/battleMap.ts';
import type { Brush, BrushTool } from '../core/map/brush.ts';
import { floorAt } from '../core/map/floors.ts';
import { propAt } from '../core/map/props.ts';
import { secretAt } from '../core/map/secrets.ts';
import { placedIdFor } from '../core/state/maps.ts';
import type { Store } from '../core/state/store.ts';

type EditTool = (map: BattleMap, tile: Tile, isFirst: boolean) => void;

const at = (tile: Tile) => (each: { readonly tile: Tile }) =>
  each.tile.x === tile.x && each.tile.y === tile.y;

function onFirst(edit: (map: BattleMap, tile: Tile) => void): EditTool {
  return (map, tile, isFirst) => {
    if (isFirst) {
      edit(map, tile);
    }
  };
}

function editSecret(store: Store, brush: Brush): EditTool {
  return onFirst((map, tile) => {
    const {
      secretTool,
      secretDifficulty,
      secretDamage,
      secretSize,
      trapKind,
      trapDisarm,
      trapHold,
      linking,
    } = brush.get();
    const secret = secretAt(map, tile);
    if (secretTool === 'reveal') {
      if (secret) {
        store.dispatch({ type: 'revealSecret', map: map.id, secret: secret.id });
      }
      return;
    }
    if (secretTool === 'link') {
      if (secret && (linking === null || linking === secret.id)) {
        const source = secret.kind === 'lever' || secret.kind === 'door' || secret.kind === 'trap';
        brush.set({ linking: linking === secret.id || !source ? null : secret.id });
      } else if (secret && linking) {
        store.dispatch({ type: 'linkSecret', map: map.id, lever: linking, target: secret.id });
      }
      return;
    }
    store.dispatch({
      type: 'placeSecret',
      map: map.id,
      tile,
      kind: secretTool === 'remove' ? null : secretTool,
      difficulty: secretDifficulty,
      damage: secretDamage,
      size: secretSize,
      ...(secretTool === 'trap' ? { trap: trapKind, disarm: trapDisarm, hold: trapHold } : {}),
    });
  });
}

function editProp(store: Store, brush: Brush): EditTool {
  return (map, tile) => {
    const { prop } = brush.get();
    if ((propAt(map, tile)?.kind ?? null) !== prop) {
      store.dispatch({ type: 'placeProp', map: map.id, tile, kind: prop });
    }
  };
}

function editExit(store: Store, brush: Brush): EditTool {
  return onFirst((map, tile) => {
    const placed = map.exits.find(at(tile));
    if (!placed) {
      store.dispatch({ type: 'placeExit', map: map.id, tile });
    }
    brush.set({ exit: placed?.id ?? placedIdFor(map.exits, 'exit') });
  });
}

function editVendor(store: Store, brush: Brush): EditTool {
  return onFirst((map, tile) => {
    const placed = map.vendors.find(at(tile));
    if (!placed) {
      store.dispatch({
        type: 'placeVendor',
        map: map.id,
        tile,
        name: text('vendor_default_name', { value: map.vendors.length + 1 }),
      });
    }
    brush.set({ vendor: placed?.id ?? placedIdFor(map.vendors, 'vendor') });
  });
}

function editPerson(store: Store, brush: Brush): EditTool {
  return onFirst((map, tile) => {
    const placed = map.people.find(at(tile));
    if (!placed) {
      store.dispatch({
        type: 'placePerson',
        map: map.id,
        tile,
        name: text('person_default_name', { value: map.people.length + 1 }),
      });
    }
    brush.set({ person: placed?.id ?? placedIdFor(map.people, 'person') });
  });
}

function editFoe(store: Store, brush: Brush): EditTool {
  return onFirst((map, tile) => {
    const { foeTemplate, foeHidden } = brush.get();
    store.dispatch({
      type: 'placeFoe',
      map: map.id,
      tile,
      template: foeTemplate,
      hidden: foeHidden,
    });
  });
}

function paint(store: Store, terrain: Terrain): EditTool {
  return (map, tile) => {
    if (terrainAt(map, tile) !== terrain) {
      store.dispatch({ type: 'paintTile', map: map.id, tile, terrain });
    }
  };
}

export function mapEditHandler(store: Store, brush: Brush): EditTool {
  const tools: Partial<Record<BrushTool, EditTool>> = {
    measure: onFirst((_, tile) => brush.set({ origin: tile })),
    secrets: editSecret(store, brush),
    props: editProp(store, brush),
    exits: editExit(store, brush),
    vendors: editVendor(store, brush),
    people: editPerson(store, brush),
    foes: editFoe(store, brush),
    floors: (map, tile) => {
      const { floorMaterial } = brush.get();
      if (floorAt(map, tile) !== floorMaterial) {
        store.dispatch({ type: 'paintFloor', map: map.id, tile, material: floorMaterial });
      }
    },
  };
  return (map, tile, isFirst) => {
    const { tool } = brush.get();
    const edit = tools[tool] ?? paint(store, tool as Terrain);
    edit(map, tile, isFirst);
  };
}
