import { isDown } from '../fight/fight.ts';
import type { Action } from '../state/actions.ts';
import type { GameState } from '../state/gameState.ts';
import { placeCompleted } from '../world/progress.ts';
import type { Look } from './look.ts';

export function beatenTemplates(before: GameState, after: GameState, action: Action): string[] {
  const fight = before.fight;
  if (action.type === 'endEncounter' && fight && after.fight?.exploring) {
    return [...fight.defeated];
  }
  if (action.type !== 'endFight' || !fight || after.fight || fight.exploring) {
    return [];
  }
  const foes = fight.fighters.filter((each) => each.side !== 'party');
  const won = foes.length > 0 && foes.every((each) => isDown(before, each));
  return won
    ? foes.flatMap((each) => (each.source.kind === 'monster' ? [each.source.template] : []))
    : [];
}

function completedNow(before: GameState, after: GameState): string[] {
  return Object.values(after.places)
    .filter((place) => {
      const was = before.places[place.id];
      return placeCompleted(after, place) && (!was || !placeCompleted(before, was));
    })
    .map((place) => place.id);
}

function fightsChanged(before: GameState, after: GameState): boolean {
  if (before.maps === after.maps) {
    return false;
  }
  if (Object.keys(before.maps).length !== Object.keys(after.maps).length) {
    return true;
  }
  return Object.entries(after.maps).some(([id, map]) => {
    const was = before.maps[id];
    return was !== map && (!was || was.exits !== map.exits || was.foes !== map.foes);
  });
}

function earnedLooks(before: GameState, after: GameState, action: Action): Look[] {
  const beaten = beatenTemplates(before, after, action);
  const completed =
    before.progress === after.progress &&
    before.places === after.places &&
    !fightsChanged(before, after)
      ? []
      : completedNow(before, after);
  const was = before.progress.arena ?? [];
  const challenged = (after.progress.arena ?? []).filter((id) => !was.includes(id));
  if (beaten.length === 0 && completed.length === 0 && challenged.length === 0) {
    return [];
  }
  return Object.values(after.looks).filter(
    (look) =>
      (look.reward?.kind === 'monster' && beaten.includes(look.reward.id)) ||
      (look.reward?.kind === 'place' && completed.includes(look.reward.id)) ||
      (look.reward?.kind === 'arena' && challenged.includes(look.reward.id)),
  );
}

export function newlyEarned(before: GameState, after: GameState, action: Action): Look[] {
  return earnedLooks(before, after, action).filter((look) =>
    Object.values(before.characters).some((character) => !character.owned?.includes(look.id)),
  );
}

export function withEarnedLooks(before: GameState, after: GameState, action: Action): GameState {
  const earned = earnedLooks(before, after, action);
  if (earned.length === 0) {
    return after;
  }
  const characters = Object.fromEntries(
    Object.entries(after.characters).map(([id, character]) => {
      const owned = character.owned ?? [];
      const added = earned.map((look) => look.id).filter((look) => !owned.includes(look));
      return [id, added.length > 0 ? { ...character, owned: [...owned, ...added] } : character];
    }),
  );
  return { ...after, characters };
}
