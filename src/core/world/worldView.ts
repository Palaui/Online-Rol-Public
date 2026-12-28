import type { BrushState } from '../map/brush.ts';
import { stagedScene } from '../scenes/scenes.ts';
import type { GameState } from '../state/gameState.ts';

export function worldShown(state: GameState, brush: BrushState): boolean {
  if (stagedScene(brush.scenePreview ?? state)) {
    return false;
  }
  if (state.profile === 'master') {
    return state.viewingMap === null && (state.viewingWorld || brush.page === 'sheet');
  }
  if (brush.playerView === 'world') {
    return true;
  }
  if (brush.playerView === 'fight' && state.fight) {
    return false;
  }
  return brush.page === 'sheet' || brush.page === 'maps' || brush.page === 'campaigns';
}
