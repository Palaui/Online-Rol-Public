import { text } from '../content/text/texts.ts';
import {
  FACTIONS,
  type Faction,
  HIGHEST_REPUTATION,
  isFaction,
  knownFactions,
  LOWEST_REPUTATION,
  pointsOf,
  standingFor,
  standingOf,
} from '../core/reputation/reputation.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { EntryContent, EntryContext } from './bookEntries.ts';
import { button, element, textButton } from './dom.ts';
import { FACTION_MARKS, factionAbout, factionName, standingName } from './reputationText.ts';

const MASTER_STEPS = [-10, -5, 5, 10] as const;

export function visibleFactions(state: GameState): Faction[] {
  return state.profile === 'master' ? [...FACTIONS] : knownFactions(state);
}

function standingLine(state: GameState, faction: Faction): string {
  const points = state.reputation[faction];
  if (points === undefined) {
    return text('groups_unknown');
  }
  const word =
    faction === 'guilds'
      ? text('guild_rank', { rank: standingFor(faction, points) })
      : standingName(standingOf(points));
  return `${word} · ${text('groups_points', { points })}`;
}

function meter(state: GameState, faction: Faction): HTMLElement {
  const points = pointsOf(state, faction);
  const floor = faction === 'guilds' ? 0 : LOWEST_REPUTATION;
  const span = HIGHEST_REPUTATION - floor;
  const bar = element('span', 'reputation__bar');
  const fill = element(
    'span',
    `reputation__fill reputation__fill--${faction === 'guilds' ? 'guilds' : standingOf(points)}`,
  );
  const from = (Math.max(floor, Math.min(points, 0)) - floor) / span;
  const to = (Math.max(points, 0) - floor) / span;
  fill.style.left = `${from * 100}%`;
  fill.style.width = `${Math.max(to - from, 0.01) * 100}%`;
  bar.append(fill, ...(faction === 'guilds' ? [] : [element('span', 'reputation__zero')]));
  return bar;
}

export function groupRow(state: GameState, faction: Faction, open: () => void): HTMLElement {
  const row = button('catalogue__entry', factionName(faction), open);
  row.append(
    element('span', 'catalogue__icon', [FACTION_MARKS[faction]]),
    element('span', 'catalogue__text', [
      element('strong', '', [factionName(faction)]),
      element('small', '', [standingLine(state, faction)]),
      ...(state.reputation[faction] === undefined ? [] : [meter(state, faction)]),
    ]),
  );
  return row;
}

function masterTools(context: EntryContext, faction: Faction): HTMLElement[] {
  const { store, state } = context;
  return [
    element('p', 'field__hint', [text('groups_master_hint')]),
    element(
      'div',
      'book__tools',
      MASTER_STEPS.map((amount) =>
        textButton('text-button', amount > 0 ? `+${amount}` : String(amount), () =>
          store.dispatch({ type: 'shiftReputation', faction, amount }),
        ),
      ),
    ),
    ...(state.reputation[faction] === undefined
      ? []
      : [
          element('div', 'book__tools', [
            textButton('text-button text-button--danger', text('groups_hide'), () =>
              store.dispatch({ type: 'setReputation', faction, points: null }),
            ),
          ]),
        ]),
  ];
}

export function groupEntry(context: EntryContext, id: string): EntryContent {
  const { state, isMaster } = context;
  if (!isFaction(id)) {
    return { title: '?', badge: '', actions: () => [], render: () => [] };
  }
  return {
    title: factionName(id),
    badge: '',
    actions: () => [],
    render: () => [
      element('p', 'book__kind', [`${FACTION_MARKS[id]} ${standingLine(state, id)}`]),
      ...(state.reputation[id] === undefined ? [] : [meter(state, id)]),
      element('p', '', [factionAbout(id)]),
      ...(isMaster ? masterTools(context, id) : []),
    ],
  };
}
