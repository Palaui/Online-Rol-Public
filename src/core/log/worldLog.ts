import type { Action } from '../state/actions.ts';
import { characterName } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { WAKE_HOUR } from '../world/innSleep.ts';
import { clockOf, twoDigits } from '../world/travelTime.ts';
import { type Line, line } from './logLine.ts';

function clock(time: number): string {
  const { hours, minutes } = clockOf(time);
  return `${twoDigits(hours)}:${twoDigits(minutes)}`;
}

function restParams(state: GameState): Record<string, string | number> {
  const report = state.restReport;
  if (!report) {
    return { from: '', to: '', healed: '—', price: 0 };
  }
  const healed = report.characters
    .filter((each) => each.healed > 0)
    .map((each) => `${characterName(state, each.id)} +${each.healed}`)
    .join(', ');
  return {
    from: clock(report.from),
    to: clock(report.to),
    healed: healed || '—',
    price: report.price ?? 0,
  };
}

export function worldLines(before: GameState, after: GameState, action: Action): Line[] | null {
  switch (action.type) {
    case 'nightRumour': {
      const place = Object.values(after.places).find(
        (each) => each.discovered && !before.places[each.id]?.discovered,
      );
      const family = Object.values(after.monsterFamilies).find((each) =>
        Object.values(after.monsters).some(
          (monster) =>
            monster.family === each.id &&
            after.revealed.monster.includes(monster.id) &&
            !before.revealed.monster.includes(monster.id),
        ),
      );
      const about = place?.name ?? family?.name;
      const teller = Object.values(after.maps)
        .flatMap((map) => map.people)
        .find((each) => each.id === action.person);
      return about ? [line('night_rumour', { who: teller?.name ?? '', about })] : [];
    }
    case 'meetOnRoad': {
      const map = action.map ? after.maps[action.map] : undefined;
      return map && after.fight?.map === map.id ? [line('waylaid', { map: map.name })] : [];
    }
    case 'waitUntil':
      return after === before
        ? []
        : [
            line('waited', {
              who: characterName(after, action.character),
              hour: twoDigits(action.hour),
              ...restParams(after),
            }),
          ];
    case 'sleepAtInn':
      return after === before
        ? []
        : [
            line('slept', {
              who: characterName(after, action.character),
              hour: twoDigits(WAKE_HOUR),
              ...restParams(after),
            }),
          ];
    case 'sleepAtHome':
      return after === before
        ? []
        : [line('slept_home', { hour: twoDigits(WAKE_HOUR), ...restParams(after) })];
    case 'travel': {
      const place = after.journey.place ? after.places[after.journey.place] : undefined;
      return place ? [line('travel', { to: place.name })] : [];
    }
    case 'takeExit': {
      const found = Object.values(after.places).find(
        (each) => each.kind === 'anchor' && each.discovered && !before.places[each.id]?.discovered,
      );
      const exit = before.fight
        ? before.maps[before.fight.map]?.exits.find(
            (each) => each.tile.x === action.tile.x && each.tile.y === action.tile.y,
          )
        : undefined;
      const gone = before.fight !== null && after.fight === null && after.journey.place;
      const out = gone ? after.places[after.journey.place ?? ''] : undefined;
      const who = before.fight?.fighters.find((each) => each.id === action.fighter)?.name ?? '';
      const walking = exit !== undefined && exit.to === null && !exit.vein;
      return [
        ...(found ? [line('anchor_found', { who, name: found.name })] : []),
        ...(out && !walking ? [line('vein_out', { name: out.name })] : []),
        ...(walking && after.fight?.leaving && !before.fight?.leaving
          ? [line('leave_proposed', { who })]
          : []),
        ...(walking && out ? [line('left_map', { name: out.name })] : []),
      ];
    }
    case 'leaveChoice': {
      const map = before.fight ? (before.maps[before.fight.map]?.name ?? '') : '';
      const place = after.journey.place ? (after.places[after.journey.place]?.name ?? '') : '';
      if (before.fight?.leaving && after.fight === null) {
        return [line('left_map', { name: place })];
      }
      return before.fight?.leaving && after.fight && !after.fight.leaving
        ? [line('leave_stayed', { map })]
        : [];
    }
    case 'rest':
      return after === before
        ? []
        : [line(action.rest === 'long' ? 'rest_long' : 'rest_short', restParams(after))];
    default:
      return null;
  }
}
