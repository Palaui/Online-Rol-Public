import type { BattleMap } from '../map/battleMap.ts';
import { foundBy, isSprung, PARTY } from '../map/secrets.ts';
import { questStatus, questsOffered } from '../quests/quests.ts';
import { isRevealed } from '../reveal/reveal.ts';
import type { GameState } from '../state/gameState.ts';
import type { Place } from './places.ts';

interface PlaceFacts {
  readonly completed: boolean;
  readonly unexplored: boolean;
  readonly chests: number;
  readonly books: number;
  readonly families: readonly string[];
  readonly quests: number;
  readonly people: number;
  readonly shops: number;
}

function visited(state: GameState, place: Place, maps: readonly BattleMap[]): boolean {
  const progress = state.progress;
  return (
    state.journey.place === place.id ||
    (progress.visited ?? []).includes(place.id) ||
    progress.completedPlaces.includes(place.id) ||
    maps.some(
      (map) =>
        progress.wonMaps.includes(map.id) ||
        map.explored?.includes('1') ||
        (state.journey.talked ?? []).some((key) => key.startsWith(`${map.id}/`)),
    )
  );
}

export function placeFacts(state: GameState, place: Place): PlaceFacts {
  const maps = place.maps.flatMap((id) => {
    const map = state.maps[id];
    return map ? [map] : [];
  });
  const waiting = (kind: 'chest' | 'book') =>
    maps.reduce(
      (sum, map) =>
        sum +
        map.secrets.filter(
          (secret) =>
            secret.kind === kind && foundBy(map, secret.id, PARTY) && !isSprung(map, secret.id),
        ).length,
      0,
    );
  const families = new Set(
    maps.flatMap((map) =>
      map.foes.flatMap((foe) => {
        const monster = state.monsters[foe.template];
        const family = monster?.family ? state.monsterFamilies[monster.family] : undefined;
        return family && isRevealed(state, 'monster', foe.template) ? [family.name] : [];
      }),
    ),
  );
  const quests = maps.reduce(
    (sum, map) =>
      sum +
      map.people.reduce(
        (count, person) =>
          count +
          questsOffered(state, { map: map.id, person: person.id }).filter(
            (quest) => questStatus(state, quest.id) !== 'done',
          ).length,
        0,
      ),
    0,
  );
  return {
    completed: state.progress.completedPlaces.includes(place.id),
    unexplored: maps.length > 0 && !visited(state, place, maps),
    chests: waiting('chest'),
    books: waiting('book'),
    families: [...families].sort((a, b) => a.localeCompare(b, 'ca')),
    quests,
    people: maps.reduce((sum, map) => sum + map.people.length, 0),
    shops: maps.reduce((sum, map) => sum + map.vendors.length, 0),
  };
}
