import type { GameState } from '../state/gameState.ts';
import { isRecord } from './saveCheckers.ts';
import { isGameState } from './saveChecks.ts';
import { UPGRADES } from './saveUpgrades.ts';

export const SAVE_VERSION = 75;
const OLDEST_SAVE_VERSION = 1;

interface SaveFile {
  readonly version: number;
  readonly state: GameState;
}

function upgraded(version: number, state: unknown): unknown {
  let current = state;
  for (let step = version; step < SAVE_VERSION; step += 1) {
    const upgrade = UPGRADES[step];
    if (!upgrade || !isRecord(current)) {
      return null;
    }
    current = upgrade(current);
  }
  return current;
}

export function serializeState(state: GameState): string {
  const file: SaveFile = { version: SAVE_VERSION, state };
  return JSON.stringify(file);
}

export function restoreState(text: string): GameState | null {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(file)) {
    return null;
  }
  const { version } = file;
  if (typeof version !== 'number' || version < OLDEST_SAVE_VERSION || version > SAVE_VERSION) {
    return null;
  }
  const state = upgraded(version, file.state);
  return isGameState(state) ? state : null;
}
