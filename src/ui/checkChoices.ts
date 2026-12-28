import { text } from '../content/text/texts.ts';
import type { StepCheck } from '../core/quests/steps.ts';
import type { GameState } from '../core/state/gameState.ts';

const MANUAL = '';
const SEEN = 'seen';
const TALK = 'talk:';
const REACH = 'reach:';
const WON = 'won:';

export function checkValue(check: StepCheck | undefined): string {
  switch (check?.kind) {
    case 'beaten':
      return check.template;
    case 'talk':
      return `${TALK}${check.map}/${check.person}`;
    case 'reach':
      return `${REACH}${check.place}`;
    case 'won':
      return `${WON}${check.map}`;
    case 'seen':
      return SEEN;
    default:
      return MANUAL;
  }
}

export function checkOptions(
  state: GameState,
  current: StepCheck | undefined,
): { readonly value: string; readonly label: string }[] {
  const monsters = Object.values(state.monsters).sort((a, b) => a.name.localeCompare(b.name, 'ca'));
  const places = Object.values(state.places).sort((a, b) => a.name.localeCompare(b.name, 'ca'));
  return [
    { value: MANUAL, label: text('quest_step_manual') },
    ...(current?.kind === 'seen' ? [{ value: SEEN, label: text('quest_step_seen') }] : []),
    ...Object.values(state.maps).flatMap((map) =>
      map.people.map((person) => ({
        value: `${TALK}${map.id}/${person.id}`,
        label: text('quest_step_talk', { name: person.name, map: map.name }),
      })),
    ),
    ...Object.values(state.maps)
      .filter((map) => map.foes.length > 0)
      .map((map) => ({
        value: `${WON}${map.id}`,
        label: text('quest_step_won', { map: map.name }),
      })),
    ...places.map((place) => ({
      value: `${REACH}${place.id}`,
      label: text('quest_step_reach', { name: place.name }),
    })),
    ...monsters.map((monster) => ({
      value: monster.id,
      label: text('quest_step_beaten', { name: monster.name }),
    })),
  ];
}

export function checkFromValue(value: string, current: StepCheck | undefined): StepCheck | null {
  if (value === MANUAL) {
    return null;
  }
  if (value === SEEN) {
    return current ?? null;
  }
  if (value.startsWith(TALK)) {
    const [map = '', person = ''] = value.slice(TALK.length).split('/');
    return { kind: 'talk', map, person };
  }
  if (value.startsWith(WON)) {
    return { kind: 'won', map: value.slice(WON.length) };
  }
  if (value.startsWith(REACH)) {
    return { kind: 'reach', place: value.slice(REACH.length) };
  }
  return { kind: 'beaten', template: value };
}
