import type { Fight } from '../fight/fight.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { isRevealed, type Revealed, type RevealKind } from './reveal.ts';

function partyPieces(state: GameState): Piece[] {
  const held = Object.values(state.characters).flatMap((character) => [
    character.core,
    ...character.passives,
    ...character.weapons,
    ...character.skills,
    ...character.bank,
  ]);
  return [...held, ...state.spoils].filter((piece): piece is Piece => piece !== null);
}

function piecesIds(pieces: readonly Piece[]): { gem: string[]; weapon: string[] } {
  const gem: string[] = [];
  const weapon: string[] = [];
  for (const piece of pieces) {
    if (piece.kind === 'gem') {
      gem.push(piece.gem);
    } else if (piece.kind === 'weapon') {
      weapon.push(piece.weapon);
      for (const inside of piece.gems) {
        if (inside) {
          gem.push(inside.gem);
        }
      }
    }
  }
  return { gem, weapon };
}

function foughtMonsters(fight: Fight | null): string[] {
  if (!fight || fight.exploring) {
    return [];
  }
  return fight.fighters.flatMap((fighter) =>
    fighter.source.kind === 'monster' && !fighter.hidden ? [fighter.source.template] : [],
  );
}

export function withFoundRevealed(before: GameState, after: GameState): GameState {
  if (
    after.characters === before.characters &&
    after.spoils === before.spoils &&
    after.fight === before.fight
  ) {
    return after;
  }
  const piecesMoved =
    after.characters !== before.characters ||
    after.spoils !== before.spoils ||
    after.gems !== before.gems ||
    after.weapons !== before.weapons;
  const found: Readonly<Record<RevealKind, readonly string[]>> = {
    ...(piecesMoved ? piecesIds(partyPieces(after)) : { gem: [], weapon: [] }),
    monster: foughtMonsters(after.fight),
  };
  const exists: Record<RevealKind, (id: string) => boolean> = {
    gem: (id) => id in after.gems,
    weapon: (id) => id in after.weapons,
    monster: (id) => id in after.monsters,
  };
  let changed = false;
  const revealed = Object.fromEntries(
    (Object.keys(found) as RevealKind[]).map((kind) => {
      const fresh = [...new Set(found[kind])].filter(
        (id) => exists[kind](id) && !isRevealed(after, kind, id),
      );
      changed ||= fresh.length > 0;
      return [kind, [...after.revealed[kind], ...fresh]];
    }),
  ) as unknown as Revealed;
  return changed ? { ...after, revealed } : after;
}
