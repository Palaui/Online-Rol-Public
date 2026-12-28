import { text } from '../content/text/texts.ts';
import type { Facing } from '../core/fight/fight.ts';
import { type Fight, fighterHealth, fightResult } from '../core/fight/fight.ts';
import { foeInView } from '../core/fight/stride.ts';
import { canWalk, type Tile, terrainAt } from '../core/map/battleMap.ts';
import type { Brush } from '../core/map/brush.ts';
import { isSprung, secretAt } from '../core/map/secrets.ts';
import { stepBlock } from '../core/state/fightMoves.ts';
import { unavailableAt } from '../core/state/fightPlaces.ts';
import type { GameState } from '../core/state/gameState.ts';
import { actsFor } from '../core/state/playMode.ts';
import { reduce } from '../core/state/reduce.ts';
import { actingFighter } from '../core/state/roam.ts';
import type { Store } from '../core/state/store.ts';
import { useThingAt } from './fightActions.ts';
import { flashMapToast } from './mapToasts.ts';
import { openTileInfo } from './tileInfo.ts';

type StepResult = 'moved' | 'stopped' | 'used' | 'blocked' | 'none';

export const STEP_REPEAT_MILLISECONDS = 150;

const DELTAS: Readonly<Record<Facing, Tile>> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export function stepTile(tile: Tile, facing: Facing): Tile {
  const delta = DELTAS[facing];
  return { x: tile.x + delta.x, y: tile.y + delta.y };
}

export function steerable(store: Store, brush: Brush): boolean {
  const state = store.getState();
  const fight = state.fight;
  if (!fight || fightResult(state, fight) !== null || fight.leaving) {
    return false;
  }
  const shown =
    state.profile === 'master'
      ? state.viewingMap === fight.map
      : brush.get().playerView === 'fight';
  if (!shown || brush.get().photoMode) {
    return false;
  }
  const current = actingFighter(state, fight, brush.get().roamLeader);
  return current !== undefined && actsFor(state, fight, current);
}

export function stepToward(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  facing: Facing,
): StepResult {
  const state = store.getState();
  const fight = state.fight;
  if (!fight || !steerable(store, brush)) {
    return 'none';
  }
  const current = actingFighter(state, fight, brush.get().roamLeader);
  const map = state.maps[fight.map];
  if (!current || !map) {
    return 'none';
  }
  const ahead = stepTile(current.tile, facing);
  const unavailable = unavailableAt(state, fight, current, ahead);
  if (unavailable) {
    flashMapToast(root, text(`unavailable_${unavailable}`));
  }
  if (useThingAt(root, store, brush, ahead, current)) {
    return 'used';
  }
  const mark = secretAt(map, ahead);
  const unread =
    mark?.kind === 'mark' && (!isSprung(map, mark.id) || !canWalk(terrainAt(map, ahead)));
  if (unread && openTileInfo(root, store, ahead)) {
    store.dispatch({ type: 'readMark', fighter: current.id, tile: ahead });
    return 'used';
  }
  const step = { type: 'moveFighter', fighter: current.id, to: ahead, free: false } as const;
  const after = reduce(state, step);
  if (after === state) {
    if (current.facing !== facing) {
      store.dispatch({ type: 'turnFighter', fighter: current.id, facing });
    }
    const block = stepBlock(state, fight, current.id, ahead);
    if (block) {
      flashMapToast(root, text(`step_block_${block}`));
    }
    return 'blocked';
  }
  store.dispatch(step);
  return stopsWalking(state, after, current.id) ? 'stopped' : 'moved';
}

function stopsWalking(before: GameState, after: GameState, walker: string): boolean {
  const was = before.fight;
  const now = after.fight;
  if (!was || !now?.exploring) {
    return true;
  }
  const health = (state: GameState, fight: Fight) => {
    const fighter = fight.fighters.find((each) => each.id === walker);
    return fighter ? fighterHealth(state, fighter).current : 0;
  };
  return (
    (!foeInView(before, was) && foeInView(after, now)) || health(after, now) < health(before, was)
  );
}
