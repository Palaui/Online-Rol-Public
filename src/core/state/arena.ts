import { type Fight, fightResult } from '../fight/fight.ts';
import { personWithin } from '../fight/reach.ts';
import { withoutFightUses } from '../fight/uses.ts';
import type { Person } from '../map/people.ts';
import { start } from './fightOpening.ts';
import type { GameState, Piece } from './gameState.ts';
import { newPieceFor } from './pieces.ts';
import { spoilsAfter } from './spoils.ts';

export type ArenaAction = {
  readonly type: 'startChallenge';
  readonly character: string;
  readonly person: string;
  readonly challenge: string;
};

const KEEPER_REACH = 1;

export function challengesWon(state: GameState): readonly string[] {
  return state.progress.arena ?? [];
}

export function challengeOpen(person: Person, challenge: string, won: readonly string[]): boolean {
  const list = person.challenges ?? [];
  const index = list.findIndex((each) => each.id === challenge);
  const before = list[index - 1];
  return index === 0 || (index > 0 && before !== undefined && won.includes(before.id));
}

export function keeperWithin(state: GameState, character: string, person: string): Person | null {
  return state.fight?.exploring === true && !state.fight.encounter
    ? personWithin(
        state,
        character,
        person,
        (found) => (found.challenges?.length ?? 0) > 0,
        KEEPER_REACH,
      )
    : null;
}

function partyOf(fight: Fight): string[] {
  return fight.fighters.flatMap((fighter) =>
    fighter.side === 'party' && fighter.source.kind === 'character' ? [fighter.source.id] : [],
  );
}

function healed(state: GameState, party: readonly string[]): GameState {
  return {
    ...state,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => [
        id,
        party.includes(id) && character.wounds !== 0 ? { ...character, wounds: 0 } : character,
      ]),
    ),
  };
}

export function reduceArena(state: GameState, action: ArenaAction): GameState {
  const keeper = keeperWithin(state, action.character, action.person);
  const fight = state.fight;
  const challenge = keeper?.challenges?.find((each) => each.id === action.challenge);
  if (
    !keeper ||
    !fight ||
    !challenge ||
    !challengeOpen(keeper, challenge.id, challengesWon(state))
  ) {
    return state;
  }
  const party = partyOf(fight);
  const started = start(
    healed({ ...state, fight: null }, party),
    fight.map,
    party,
    challenge.monsters,
    false,
  );
  return started.fight
    ? { ...started, fight: { ...started.fight, practice: challenge.id } }
    : state;
}

export function closeChallenge(state: GameState, fight: Fight): GameState {
  const challenge = fight.practice;
  if (challenge === undefined) {
    return state;
  }
  const party = partyOf(fight);
  const won = fightResult(state, fight) === 'won';
  const first = won && !challengesWon(state).includes(challenge);
  const found = Object.values(state.maps)
    .flatMap((map) => map.people)
    .flatMap((person) => person.challenges ?? [])
    .find((each) => each.id === challenge);
  const rewards = first
    ? (found?.rewards ?? [])
        .map((piece) => newPieceFor(state, piece))
        .filter((piece): piece is Piece => piece !== null)
    : [];
  const settled: GameState = {
    ...withoutFightUses(healed(state, party)),
    fight: null,
    spoils: spoilsAfter(state, rewards),
    progress: first
      ? { ...state.progress, arena: [...challengesWon(state), challenge] }
      : state.progress,
  };
  const back = start(settled, fight.map, party, [], true);
  return back.fight ? back : settled;
}
