import { text } from '../content/text/texts.ts';
import { durationText } from '../content/text/timeText.ts';
import { voters } from '../core/decisions/decisions.ts';
import { characterName } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import type { Place } from '../core/world/places.ts';
import { placeName } from '../core/world/places.ts';
import { type RouteChoice, routeFromHere } from '../core/world/routes.ts';
import { element, textButton } from './dom.ts';

const CHOICES: readonly RouteChoice[] = ['stop', 'go'];

function roadDice(): { roll: number; pick: number } {
  return { roll: Math.floor(Math.random() * 100) + 1, pick: Math.random() };
}

function mayTravel(state: GameState): boolean {
  const exploring = state.fight?.exploring === true && !state.fight.encounter;
  return state.fight === null || exploring;
}

export function roadUnknown(state: GameState, place: Place): boolean {
  return (
    mayTravel(state) &&
    state.journey.place !== null &&
    state.journey.place !== place.id &&
    routeFromHere(state, place.id) === null
  );
}

export function travelButton(store: Store, place: Place, close: () => void): HTMLElement[] {
  const state = store.getState();
  const route = mayTravel(state) ? routeFromHere(state, place.id) : null;
  if (!route) {
    return roadUnknown(state, place)
      ? [element('small', 'field__hint', [text('travel_unknown')])]
      : [];
  }
  const via = route.stops.slice(0, -1).map((id) => placeName(state, id));
  const proposes = state.playMode === 'role' && state.profile !== 'master';
  const tools = element('div', 'party__tools');
  const confirm = () => {
    tools.replaceChildren(
      element('p', 'decision__question', [
        text(proposes ? 'travel_confirm_propose' : 'travel_confirm_move', { name: place.name }),
      ]),
      textButton('text-button text-button--primary', text('travel_yes'), () => {
        close();
        store.dispatch(
          proposes
            ? { type: 'proposeTravel', place: place.id, character: state.selected, ...roadDice() }
            : { type: 'travelTo', place: place.id, ...roadDice() },
        );
      }),
      textButton('text-button', text('travel_no'), ask),
    );
  };
  const ask = () =>
    tools.replaceChildren(
      textButton(
        'text-button text-button--primary',
        text('travel_go', { time: durationText(route.minutes) }),
        confirm,
      ),
    );
  ask();
  return [
    tools,
    ...(via.length > 0
      ? [element('small', 'field__hint', [text('travel_via', { names: via.join(', ') })])]
      : []),
    ...(travelEndsExploring(state)
      ? [element('small', 'field__hint', [text('travel_ends_explore')])]
      : []),
  ];
}

export function tripCardShown(state: GameState, world: boolean, exploring: boolean): boolean {
  return (world || exploring) && state.sceneRun === null && state.journey.proposal !== undefined;
}

export function renderTravelProposal(
  store: Store,
  state: GameState,
  floating = false,
): HTMLElement[] {
  const proposal = state.journey.proposal;
  if (!proposal) {
    return [];
  }
  const isMaster = state.profile === 'master';
  const party = voters(state);
  const missing = party.filter((character) => proposal.votes[character] === undefined);
  const route = routeFromHere(state, proposal.to);
  const buttons = CHOICES.map((choice) => {
    const who = party.filter((character) => proposal.votes[character] === choice);
    const label = text(`proposal_${choice}`);
    const pick = textButton(
      choice === 'go' ? 'text-button text-button--primary' : 'text-button',
      who.length > 0 ? `${label} · ${who.map((id) => characterName(state, id)).join(', ')}` : label,
      () =>
        store.dispatch(
          isMaster
            ? { type: 'travelVote', choice, ...roadDice() }
            : { type: 'travelVote', choice, character: state.selected, ...roadDice() },
        ),
    );
    pick.setAttribute('aria-pressed', String(proposal.votes[state.selected] === choice));
    return pick;
  });
  return [
    element('section', floating ? 'section decision route-stop' : 'section decision', [
      element('header', 'section__header', [element('h2', '', [text('proposal_title')])]),
      element('p', 'decision__question', [
        text('proposal_question', {
          who: characterName(state, proposal.by),
          to: placeName(state, proposal.to),
          time: route ? durationText(route.minutes) : '?',
        }),
      ]),
      element('div', 'party__tools', buttons),
      ...(missing.length > 0
        ? [
            element('p', 'field__hint', [
              text('decision_waiting_for', {
                names: missing.map((id) => characterName(state, id)).join(', '),
              }),
            ]),
          ]
        : []),
    ]),
  ];
}

export function travelEndsExploring(state: GameState): boolean {
  return state.fight?.exploring === true;
}

export function renderRouteStop(store: Store, state: GameState, floating = false): HTMLElement[] {
  const heading = state.journey.heading;
  const here = state.journey.place;
  if (!heading || here === null || state.journey.waylaid) {
    return [];
  }
  const isMaster = state.profile === 'master';
  const party = voters(state);
  const missing = party.filter((character) => heading.votes[character] === undefined);
  const buttons = CHOICES.map((choice) => {
    const who = party.filter((character) => heading.votes[character] === choice);
    const label =
      who.length > 0
        ? `${text(`route_${choice}`)} · ${who.map((id) => characterName(state, id)).join(', ')}`
        : text(`route_${choice}`);
    const pick = textButton(
      choice === 'go' ? 'text-button text-button--primary' : 'text-button',
      label,
      () =>
        store.dispatch(
          !isMaster
            ? { type: 'routeChoice', choice, character: state.selected, ...roadDice() }
            : { type: 'routeChoice', choice, ...roadDice() },
        ),
    );
    pick.setAttribute('aria-pressed', String(heading.votes[state.selected] === choice));
    return pick;
  });
  const route = routeFromHere(state, heading.to);
  return [
    element('section', floating ? 'section decision route-stop' : 'section decision', [
      element('header', 'section__header', [element('h2', '', [text('route_stop_title')])]),
      element('p', 'decision__question', [
        text('route_stop_question', {
          here: placeName(state, here),
          to: placeName(state, heading.to),
          time: route ? durationText(route.minutes) : '?',
        }),
      ]),
      element('div', 'party__tools', buttons),
      ...(missing.length > 0
        ? [
            element('p', 'field__hint', [
              text('decision_waiting_for', {
                names: missing.map((id) => characterName(state, id)).join(', '),
              }),
            ]),
          ]
        : []),
    ]),
  ];
}
