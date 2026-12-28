import { beatenTemplates } from '../character/lookRewards.ts';
import { withMountFound } from '../mounts/mounts.ts';
import type { Action } from '../state/actions.ts';
import type { GameState } from '../state/gameState.ts';
import { withPlacesFound } from './discovery.ts';

export function withBeatenReveals(before: GameState, after: GameState, action: Action): GameState {
  const beaten = beatenTemplates(before, after, action);
  const places = beaten.flatMap((template) => after.monsters[template]?.reveals ?? []);
  const found = places.length === 0 ? after : withPlacesFound(after, places);
  return beaten.reduce((state, template) => {
    const tamed = state.monsters[template]?.tames;
    return tamed ? withMountFound(state, tamed.mount, tamed.tier) : state;
  }, found);
}
