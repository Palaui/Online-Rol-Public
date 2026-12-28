import { voters } from '../decisions/decisions.ts';
import type { RestKind } from '../gems/gems.ts';
import { withMet } from '../quests/steps.ts';
import { withSceneOnArrival } from '../scenes/scenes.ts';
import type { GameState } from '../state/gameState.ts';
import { withPassedBy } from './discovery.ts';
import { pathSeen } from './places.ts';
import { withRest } from './rests.ts';
import { type RoadDice, type Waylaid, waylaidOnPath } from './roadEncounters.ts';
import { type Heading, type Proposal, type RouteChoice, routeFromHere } from './routes.ts';
import { travelMinutes, type WeatherToday } from './weather.ts';

export interface Journey {
  readonly place: string | null;
  readonly time: number;
  readonly shortRests: readonly string[];
  readonly talked?: readonly string[];
  readonly heading?: Heading;
  readonly proposal?: Proposal;
  readonly waylaid?: Waylaid;
  readonly quiet?: true;
  readonly veinShut?: true;
  readonly lastSafe?: string;
  readonly weatherToday?: WeatherToday;
}

export type JourneyAction =
  | ({ readonly type: 'travel'; readonly path: string } & RoadDice)
  | { readonly type: 'placeParty'; readonly place: string }
  | ({ readonly type: 'travelTo'; readonly place: string } & RoadDice)
  | ({
      readonly type: 'routeChoice';
      readonly choice: RouteChoice;
      readonly character?: string;
    } & RoadDice)
  | ({
      readonly type: 'proposeTravel';
      readonly place: string;
      readonly character: string;
    } & RoadDice)
  | ({
      readonly type: 'travelVote';
      readonly choice: RouteChoice;
      readonly character?: string;
    } & RoadDice)
  | { readonly type: 'rest'; readonly rest: RestKind; readonly force: boolean };

export function pathFromHere(state: GameState, to: string): string | null {
  const here = state.journey.place;
  const path = Object.values(state.paths).find(
    (each) => (each.from === here && each.to === to) || (each.to === here && each.from === to),
  );
  return here === null || !path ? null : path.id;
}

function arrive(state: GameState, place: string, minutes: number): GameState {
  const target = state.places[place];
  if (!target) {
    return state;
  }
  const met = withMet(
    {
      ...state,
      journey: { ...state.journey, place, time: state.journey.time + minutes },
      progress: (state.progress.visited ?? []).includes(place)
        ? state.progress
        : { ...state.progress, visited: [...(state.progress.visited ?? []), place] },
      places: target.discovered
        ? state.places
        : { ...state.places, [place]: { ...target, discovered: true } },
    },
    { kind: 'reach', place },
  );
  return withSceneOnArrival(met, place);
}

function withHeading(state: GameState, heading: Heading | null): GameState {
  const { heading: _, proposal: __, ...journey } = state.journey;
  return { ...state, journey: heading ? { ...journey, heading } : journey };
}

function travelTo(state: GameState, to: string, dice: RoadDice): GameState {
  const route = routeFromHere(state, to);
  const first = route?.legs[0];
  if (!route || !first || state.journey.waylaid) {
    return state;
  }
  const moved = reduceJourney(withHeading(state, null), { type: 'travel', path: first, ...dice });
  if (moved.journey.waylaid) {
    return withHeading(moved, route.legs.length > 1 ? { to, votes: {} } : null);
  }
  if (moved.journey.place === state.journey.place) {
    return state;
  }
  return moved.journey.place === to || moved.fight ? moved : withHeading(moved, { to, votes: {} });
}

function settle(
  state: GameState,
  heading: Heading,
  choice: RouteChoice,
  dice: RoadDice,
): GameState {
  const stopped = withHeading(state, null);
  return choice === 'go' ? travelTo(stopped, heading.to, dice) : stopped;
}

function chooseRoute(
  state: GameState,
  choice: RouteChoice,
  character: string | undefined,
  dice: RoadDice,
): GameState {
  const heading = state.journey.heading;
  if (!heading) {
    return state;
  }
  if (character === undefined) {
    return state.profile === 'master' ? settle(state, heading, choice, dice) : state;
  }
  const party = voters(state);
  if (!party.includes(character)) {
    return state;
  }
  const votes = { ...heading.votes, [character]: choice };
  if (!party.every((each) => votes[each] !== undefined)) {
    return withHeading(state, { ...heading, votes });
  }
  const going = Object.values(votes).filter((each) => each === 'go').length;
  return settle(state, heading, going * 2 > party.length ? 'go' : 'stop', dice);
}

function withProposal(state: GameState, proposal: Proposal | null): GameState {
  const { proposal: _, ...journey } = state.journey;
  return { ...state, journey: proposal ? { ...journey, proposal } : journey };
}

function mayLeave(state: GameState): boolean {
  const exploring = state.fight?.exploring === true && !state.fight.encounter;
  return (state.fight === null || exploring) && !state.journey.waylaid;
}

function settleProposal(state: GameState, proposal: Proposal, dice: RoadDice): GameState {
  const party = voters(state);
  const count = (choice: RouteChoice) =>
    party.filter((each) => proposal.votes[each] === choice).length;
  if (count('go') * 2 > party.length) {
    return travelTo(withProposal(state, null), proposal.to, dice);
  }
  if (count('stop') * 2 >= party.length) {
    return withProposal(state, null);
  }
  return withProposal(state, proposal);
}

function proposeTravel(
  state: GameState,
  place: string,
  character: string,
  dice: RoadDice,
): GameState {
  if (
    state.playMode !== 'role' ||
    !voters(state).includes(character) ||
    !mayLeave(state) ||
    !routeFromHere(state, place)
  ) {
    return state;
  }
  return settleProposal(state, { to: place, by: character, votes: { [character]: 'go' } }, dice);
}

function voteTravel(
  state: GameState,
  choice: RouteChoice,
  character: string | undefined,
  dice: RoadDice,
): GameState {
  const proposal = state.journey.proposal;
  if (!proposal) {
    return state;
  }
  if (character === undefined) {
    if (state.profile !== 'master') {
      return state;
    }
    const cleared = withProposal(state, null);
    return choice === 'go' ? travelTo(cleared, proposal.to, dice) : cleared;
  }
  if (!voters(state).includes(character)) {
    return state;
  }
  return settleProposal(
    state,
    { ...proposal, votes: { ...proposal.votes, [character]: choice } },
    dice,
  );
}

function diceOf(action: RoadDice): RoadDice {
  return {
    ...(action.roll === undefined ? {} : { roll: action.roll }),
    ...(action.pick === undefined ? {} : { pick: action.pick }),
  };
}

export function reduceJourney(state: GameState, action: JourneyAction): GameState {
  if (action.type === 'rest') {
    return withRest(state, action.rest, action.force);
  }
  if (action.type === 'placeParty') {
    return action.place in state.places ? arrive(withHeading(state, null), action.place, 0) : state;
  }
  if (action.type === 'travelTo') {
    return travelTo(state, action.place, diceOf(action));
  }
  if (action.type === 'routeChoice') {
    return chooseRoute(state, action.choice, action.character, diceOf(action));
  }
  if (action.type === 'proposeTravel') {
    return proposeTravel(state, action.place, action.character, diceOf(action));
  }
  if (action.type === 'travelVote') {
    return voteTravel(state, action.choice, action.character, diceOf(action));
  }
  const path = state.paths[action.path];
  const here = state.journey.place;
  const exploring = state.fight?.exploring === true && !state.fight.encounter;
  if (
    !path ||
    here === null ||
    (state.fight && !exploring) ||
    (path.from !== here && path.to !== here) ||
    !pathSeen(state, path) ||
    state.journey.waylaid
  ) {
    return state;
  }
  if (exploring) {
    return reduceJourney({ ...state, fight: null }, action);
  }
  const waylaid = waylaidOnPath(state, path, diceOf(action));
  if (waylaid) {
    return waylaid;
  }
  const destination = path.from === here ? path.to : path.from;
  const travelled = arrive(
    withPassedBy(withHeading(state, null), here, destination),
    destination,
    travelMinutes(state, path),
  );
  return travelled === state
    ? state
    : {
        ...travelled,
        paths: { ...travelled.paths, [path.id]: { ...path, discovered: true } },
      };
}
