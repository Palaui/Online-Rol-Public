import { MERGE_COPIES } from '../gems/devices.ts';
import { gemFitsWeapon } from '../gems/gems.ts';
import type { NewPiece } from './actions.ts';
import type { GameState, Piece } from './gameState.ts';

export function newPieceFor(state: GameState, piece: NewPiece): Piece | null {
  if (piece.kind === 'device') {
    return MERGE_COPIES.includes(piece.copies) ? { kind: 'device', copies: piece.copies } : null;
  }
  if (piece.kind === 'gem') {
    return state.gems[piece.gem] ? { kind: 'gem', gem: piece.gem } : null;
  }
  const weapon = state.weapons[piece.weapon];
  const preset = piece.gems?.length ? piece.gems : (weapon?.gems ?? []);
  const presetFits = preset.every((id) => {
    const gem = state.gems[id];
    return gem !== undefined && weapon !== undefined && gemFitsWeapon(gem, weapon);
  });
  return weapon && presetFits && preset.length <= weapon.gemSlots
    ? {
        kind: 'weapon',
        weapon: weapon.id,
        gems: Array.from({ length: weapon.gemSlots }, (_, slot) => {
          const gem = preset[slot];
          return gem === undefined ? null : { kind: 'gem' as const, gem };
        }),
      }
    : null;
}
