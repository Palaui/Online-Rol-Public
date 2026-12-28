import type { Tile } from '../map/battleMap.ts';
import { generatedRivers, MOST_RIVERS, withoutRiver, withRiverFrom } from '../world/rivers.ts';
import {
  WORLD_TERRAINS,
  type WorldTerrain,
  type WorldText,
  withWorldTerrain,
  worldFromText,
  worldTextProblem,
} from '../world/worldMap.ts';
import type { GameState } from './gameState.ts';

export type WorldAction =
  | {
      readonly type: 'paintWorld';
      readonly tiles: readonly Tile[];
      readonly terrain: WorldTerrain;
    }
  | { readonly type: 'importWorld'; readonly text: WorldText }
  | { readonly type: 'addRiver'; readonly tile: Tile }
  | { readonly type: 'deleteRiver'; readonly id: string }
  | { readonly type: 'generateRivers'; readonly count: number }
  | { readonly type: 'viewWorld'; readonly open: boolean };

export function reduceWorld(state: GameState, action: WorldAction): GameState {
  switch (action.type) {
    case 'paintWorld': {
      if (!WORLD_TERRAINS.includes(action.terrain)) {
        return state;
      }
      const world = withWorldTerrain(state.world, action.tiles, action.terrain);
      return world === state.world ? state : { ...state, world };
    }
    case 'importWorld':
      return worldTextProblem(action.text) === null
        ? { ...state, world: worldFromText(action.text) }
        : state;
    case 'addRiver': {
      const world = withRiverFrom(state.world, action.tile);
      return world === state.world ? state : { ...state, world };
    }
    case 'deleteRiver': {
      const world = withoutRiver(state.world, action.id);
      return world === state.world ? state : { ...state, world };
    }
    case 'generateRivers':
      return Number.isInteger(action.count) && action.count >= 0 && action.count <= MOST_RIVERS
        ? {
            ...state,
            world: {
              ...state.world,
              rivers: generatedRivers(state.world, action.count),
            },
          }
        : state;
    case 'viewWorld':
      return {
        ...state,
        viewingWorld: action.open,
        viewingMap: action.open ? null : state.viewingMap,
      };
  }
}
