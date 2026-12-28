import { mayRestyle } from '../character/look.ts';
import { accepts, mayTakeOut, pieceAt, type SlotRef, withPieceAt } from '../character/slots.ts';
import { withRoll } from '../dice/dice.ts';
import { isDevice, partyHasDevice, withDevice } from '../gems/devices.ts';
import {
  LAST_FACE,
  type MergeRule,
  madePiece,
  mergedOf,
  mergeRule,
  needsRoll,
  outcomeFor,
} from '../gems/merging.ts';
import type { Character, GameState, Piece } from '../state/gameState.ts';
import { type PendingReward, rewardsOf, withoutReward } from './quests.ts';

export interface RewardMerge {
  readonly kind: 'gem' | 'weapon';
  readonly id: string;
  readonly face: number;
  readonly reason: string;
}

interface Claim {
  readonly character: string;
  readonly quest: string;
  readonly picks: readonly number[];
  readonly merges: readonly RewardMerge[];
  readonly at?: number;
}

export type ClaimAction = { readonly type: 'claimReward' } & Claim;

type ClaimProblem = 'no_reward' | 'pick_each' | 'cannot_merge' | 'no_room';

interface Claimed {
  readonly character: Character;
  readonly incoming: readonly Piece[];
}

type Spot = { readonly incoming: number } | { readonly slot: SlotRef };

export type Mergeable = Pick<RewardMerge, 'kind' | 'id'>;

function holds(piece: Piece | null | undefined, wanted: Mergeable): boolean {
  if (wanted.kind === 'gem') {
    return piece?.kind === 'gem' && piece.gem === wanted.id;
  }
  return piece?.kind === 'weapon' && piece.weapon === wanted.id;
}

function slotsOf(character: Character): SlotRef[] {
  const at = (area: SlotRef['area'], index: number, gemIndex?: number): SlotRef => ({
    character: character.id,
    area,
    index,
    ...(gemIndex === undefined ? {} : { gemIndex }),
  });
  return [
    ...character.bank.map((_, index) => at('bank', index)),
    ...character.passives.map((_, index) => at('passives', index)),
    ...character.weapons.map((_, index) => at('weapons', index)),
    ...character.weapons.flatMap((weapon, index) =>
      (weapon?.gems ?? []).map((_, gemIndex) => at('weaponGems', index, gemIndex)),
    ),
  ];
}

function spotsFor(state: GameState, claimed: Claimed, wanted: Mergeable): Spot[] {
  return [
    ...claimed.incoming.flatMap((piece, index) =>
      holds(piece, wanted) ? [{ incoming: index }] : [],
    ),
    ...slotsOf(claimed.character).flatMap((slot) => {
      const piece = pieceAt(claimed.character, slot);
      return piece && holds(piece, wanted) && mayTakeOut(state, slot, piece) ? [{ slot }] : [];
    }),
  ];
}

function ruleFor(state: GameState, wanted: Mergeable): MergeRule | null {
  const piece: Piece =
    wanted.kind === 'gem'
      ? { kind: 'gem', gem: wanted.id }
      : { kind: 'weapon', weapon: wanted.id, gems: [] };
  const merging = mergedOf(state, piece);
  return merging && mergeRule(state, merging);
}

export function mergeableIn(claimed: Claimed): Mergeable[] {
  const found = new Map<string, Mergeable>();
  const pieces = [
    ...claimed.incoming,
    ...slotsOf(claimed.character).map((slot) => pieceAt(claimed.character, slot)),
  ];
  for (const piece of pieces) {
    if (piece?.kind === 'gem') {
      found.set(`gem|${piece.gem}`, { kind: 'gem', id: piece.gem });
    } else if (piece?.kind === 'weapon') {
      found.set(`weapon|${piece.weapon}`, { kind: 'weapon', id: piece.weapon });
    }
  }
  return [...found.values()];
}

export function rewardRule(state: GameState, wanted: Mergeable): MergeRule | null {
  return ruleFor(state, wanted);
}

export function canMerge(state: GameState, claimed: Claimed, wanted: Mergeable): boolean {
  const rule = ruleFor(state, wanted);
  return (
    rule !== null &&
    partyHasDevice(state, rule.cost) &&
    spotsFor(state, claimed, wanted).length >= rule.cost
  );
}

function mergeOnce(state: GameState, claimed: Claimed, merge: RewardMerge): Claimed | null {
  const rule = ruleFor(state, merge);
  const into = rule && outcomeFor(rule, merge.face);
  if (!rule || !into || !canMerge(state, claimed, merge)) {
    return null;
  }
  const used = spotsFor(state, claimed, merge).slice(0, rule.cost);
  const made = madePiece(into);
  let character = claimed.character;
  const taken = new Set<number>();
  for (const spot of used) {
    if ('slot' in spot) {
      character = withPieceAt(character, spot.slot, null);
    } else {
      taken.add(spot.incoming);
    }
  }
  const incoming = claimed.incoming.filter((_, index) => !taken.has(index));
  const home = used.find(
    (spot): spot is { readonly slot: SlotRef } =>
      'slot' in spot && spot.slot.area !== 'bank' && accepts(state, spot.slot, made),
  );
  return home
    ? { character: withPieceAt(character, home.slot, made), incoming }
    : { character, incoming: [...incoming, made] };
}

export function chosenPieces(reward: PendingReward, picks: readonly number[]): Piece[] | null {
  if (picks.length !== reward.choices.length) {
    return null;
  }
  const chosen = reward.choices.map((choice, index) => choice[picks[index] ?? -1]);
  return chosen.every((piece): piece is Piece => piece !== undefined)
    ? [...reward.simple, ...chosen]
    : null;
}

export function afterMerges(
  state: GameState,
  character: Character,
  incoming: readonly Piece[],
  merges: readonly RewardMerge[],
): Claimed | null {
  let claimed: Claimed | null = { character, incoming };
  for (const merge of merges) {
    claimed = claimed && mergeOnce(state, claimed, merge);
  }
  return claimed;
}

export function worn(state: GameState, character: Character, pieces: readonly Piece[]): Claimed {
  let wearing = character;
  const rest: Piece[] = [];
  for (const piece of pieces) {
    const empty = slotsOf(wearing).find(
      (slot) =>
        (slot.area === 'weapons' || slot.area === 'passives') &&
        pieceAt(wearing, slot) === null &&
        accepts(state, slot, piece),
    );
    if (empty) {
      wearing = withPieceAt(wearing, empty, piece);
    } else {
      rest.push(piece);
    }
  }
  return { character: wearing, incoming: rest };
}

export function claimOutcome(state: GameState, claim: Claim): Claimed | ClaimProblem {
  const character = state.characters[claim.character];
  const reward = rewardsOf(state, claim.character).find((each) => each.quest === claim.quest);
  if (!character || !reward) {
    return 'no_reward';
  }
  const incoming = chosenPieces(reward, claim.picks);
  if (!incoming) {
    return 'pick_each';
  }
  const claimed = afterMerges(state, character, incoming, claim.merges);
  if (!claimed) {
    return 'cannot_merge';
  }
  const dressed = worn(
    state,
    claimed.character,
    claimed.incoming.filter((piece) => !isDevice(piece)),
  );
  const kept = dressed.incoming;
  const free = dressed.character.bank.filter((piece) => piece === null).length;
  if (free < kept.length) {
    return 'no_room';
  }
  const queue = [...kept];
  return {
    character: {
      ...dressed.character,
      bank: dressed.character.bank.map((piece) => piece ?? queue.shift() ?? null),
    },
    incoming: [],
  };
}

export function claimReward(state: GameState, claim: Claim): GameState {
  if (!mayRestyle(state, claim.character)) {
    return state;
  }
  const outcome = claimOutcome(state, claim);
  const character = state.characters[claim.character];
  if (typeof outcome === 'string' || !character) {
    return state;
  }
  const reward = rewardsOf(state, claim.character).find((each) => each.quest === claim.quest);
  const devices = (reward ? (chosenPieces(reward, claim.picks) ?? []) : []).flatMap((piece) =>
    piece.kind === 'device' ? [piece.copies] : [],
  );
  const unlocked = devices.reduce(withDevice, state);
  const rolls = claim.merges
    .filter((merge) => {
      const rule = ruleFor(state, merge);
      return rule !== null && needsRoll(rule);
    })
    .reduce(
      (all, merge) =>
        withRoll(all, {
          who: character.name,
          at: claim.at ?? 0,
          reason: merge.reason,
          spec: { count: 1, sides: LAST_FACE, modifier: 0 },
          faces: [merge.face],
        }),
      state.rolls,
    );
  return withoutReward(
    {
      ...unlocked,
      rolls,
      characters: { ...state.characters, [claim.character]: outcome.character },
    },
    claim.character,
    claim.quest,
  );
}
