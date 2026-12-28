import { pieceAt } from '../character/slots.ts';
import { personOn } from '../map/people.ts';
import type { Action } from '../state/actions.ts';
import { characterName } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { type Line, line } from './logLine.ts';

export function itemsLines(before: GameState, after: GameState, action: Action): Line[] | null {
  switch (action.type) {
    case 'stowInCart': {
      const piece = before.characters[action.character]?.bank[action.index];
      return piece && after !== before
        ? [line('stowed', { who: characterName(after, action.character) }, { pieces: [piece] })]
        : [];
    }
    case 'takeFromCart': {
      const piece = before.cart?.[action.index];
      return piece && after !== before
        ? [line('unstowed', { who: characterName(after, action.character) }, { pieces: [piece] })]
        : [];
    }
    case 'stowInChest': {
      const piece = before.characters[action.character]?.bank[action.index];
      return piece && after !== before
        ? [
            line(
              'chest_stowed',
              { who: characterName(after, action.character) },
              { pieces: [piece] },
            ),
          ]
        : [];
    }
    case 'takeFromChest': {
      const piece = before.chest[action.index];
      return piece && after !== before
        ? [
            line(
              'chest_unstowed',
              { who: characterName(after, action.character) },
              { pieces: [piece] },
            ),
          ]
        : [];
    }
    case 'dismantle': {
      const who = before.characters[action.slot.character];
      const piece = who ? pieceAt(who, action.slot) : undefined;
      return piece && after !== before
        ? [line('dismantled', { who: who?.name ?? '' }, { pieces: [piece] })]
        : [];
    }
    case 'tierUp': {
      const who = before.characters[action.slot.character];
      const piece = who ? pieceAt(who, action.slot) : undefined;
      const made = after.characters[action.slot.character];
      const into = made ? pieceAt(made, action.slot) : undefined;
      return piece && into && after !== before
        ? [line('tiered_up', { who: who?.name ?? '' }, { pieces: [piece, into] })]
        : [];
    }
    case 'useSpoil': {
      const piece = before.spoils[action.index];
      return piece && after !== before
        ? [
            line(
              'spoils_used',
              { who: characterName(after, action.character) },
              { pieces: [piece] },
            ),
          ]
        : [];
    }
    case 'takeSpoil':
    case 'equipSpoil':
    case 'placeSpoil': {
      const piece = before.spoils[action.index];
      return piece && after !== before
        ? [
            line(
              'spoils_taken',
              { who: characterName(after, action.character) },
              { pieces: [piece] },
            ),
          ]
        : [];
    }
    case 'dropFromBank': {
      const piece = before.characters[action.character]?.bank[action.index];
      return piece && after !== before
        ? [
            line(
              'bank_dropped',
              { who: characterName(after, action.character) },
              { pieces: [piece] },
            ),
          ]
        : [];
    }
    case 'buyFromVendor': {
      const vendor = before.fight
        ? before.maps[before.fight.map]?.vendors.find((each) => each.id === action.vendor)
        : undefined;
      const item = vendor?.stock[action.item];
      if (!item || after === before) {
        return [];
      }
      const bought = line(
        'bought',
        { who: characterName(after, action.character), price: item.price },
        { stock: item.piece },
      );
      const rumour = item.piece.kind === 'rumour' ? item.piece : null;
      if (rumour?.about === 'place') {
        return [bought, line('rumour_place', { name: after.places[rumour.id]?.name ?? '' })];
      }
      if (rumour) {
        return [
          bought,
          line('rumour_family', { name: after.monsterFamilies[rumour.id]?.name ?? '' }),
        ];
      }
      return [bought];
    }
    case 'sellToVendor': {
      const piece = before.characters[action.character]?.bank[action.slot];
      return piece
        ? [line('sold', { who: characterName(after, action.character) }, { pieces: [piece] })]
        : [];
    }
    case 'healAtPerson': {
      const healer = before.fight ? personOn(before, before.fight.map, action.person) : undefined;
      return [
        line('healed_by', {
          who: characterName(after, action.character),
          healer: healer?.name ?? '',
        }),
      ];
    }
    case 'unfixGem':
      return [line('unfixed', { who: characterName(after, action.character) })];
    default:
      return null;
  }
}
