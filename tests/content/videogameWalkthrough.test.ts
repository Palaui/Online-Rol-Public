import { describe, expect, it } from 'vitest';
import { decisionsDue } from '../../src/core/decisions/decisions.ts';
import { WAITING_FOR_INITIATIVE } from '../../src/core/fight/fight.ts';
import { canWalk, type Tile, terrainAt } from '../../src/core/map/battleMap.ts';
import { withExplored } from '../../src/core/map/fog.ts';
import { machineActions } from '../../src/core/online/machine.ts';
import { byMainOrder, questStatus, questsOffered } from '../../src/core/quests/quests.ts';
import { stepDone } from '../../src/core/quests/steps.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { roams } from '../../src/core/state/roam.ts';
import { withBeaten } from '../../src/core/world/progress.ts';
import { startedCampaign } from './startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const WORDS = { attack: () => '', bareHands: '', loot: '', initiative: '' };

function machine(state: GameState): GameState {
  let next = state;
  for (let round = 0; round < 20; round += 1) {
    const actions = machineActions({ ...next, profile: 'master' }, () => 0.5, 0, WORDS);
    if (actions.length === 0) {
      return next;
    }
    next = { ...play({ ...next, profile: 'master' }, ...actions), profile: next.profile };
  }
  return next;
}

function playable(state: GameState, why: string): void {
  const fight = state.fight;
  if (!fight) {
    return;
  }
  const someoneActs = roams(state, fight) || fight.turn !== WAITING_FOR_INITIATIVE;
  expect(
    someoneActs,
    `${why}: on ${fight.map} nobody can act, waiting for an initiative nobody rolls`,
  ).toBe(true);
}

function placeOfMap(state: GameState, map: string): string | null {
  const direct = Object.values(state.places).find((place) => place.maps.includes(map));
  if (direct) {
    return direct.id;
  }
  const from = Object.values(state.maps).find((each) => each.exits.some((exit) => exit.to === map));
  return from && from.id !== map ? placeOfMap(state, from.id) : null;
}

function travelTo(state: GameState, place: string, why: string): GameState {
  const left = state.fight ? play(state, { type: 'endFight', pieces: [], rolls: [] }) : state;
  const here = left.journey.place;
  if (here === place) {
    return left;
  }
  const known = (id: string) => left.places[id]?.discovered === true;
  const previous = new Map<string, { readonly from: string; readonly path: string }>();
  const queue = here ? [here] : [];
  while (queue.length > 0) {
    const at = queue.shift() ?? '';
    for (const path of Object.values(left.paths)) {
      const next = path.from === at ? path.to : path.to === at ? path.from : null;
      if (next && known(next) && next !== here && !previous.has(next)) {
        previous.set(next, { from: at, path: path.id });
        queue.push(next);
      }
    }
  }
  expect(previous.has(place), `${why}: no known road from ${here} to ${place}`).toBe(true);
  const route: string[] = [];
  for (let at = place; at !== here; ) {
    const step = previous.get(at);
    if (!step) {
      break;
    }
    route.unshift(step.path);
    at = step.from;
  }
  return play(left, ...route.map((path): Action => ({ type: 'travel', path })));
}

function enter(state: GameState, map: string, why: string): GameState {
  if (state.fight?.map === map) {
    return state;
  }
  const place = placeOfMap(state, map);
  expect(place, `${why}: ${map} belongs to no place`).not.toBeNull();
  const there = travelTo(state, place ?? '', why);
  const entered = play(there, {
    type: 'startFight',
    map,
    characters: Object.keys(there.characters),
    monsters: [],
    exploring: true,
  });
  expect(entered.fight?.map, `${why}: the player cannot enter ${map}`).toBe(map);
  const settled = machine(entered);
  playable(settled, why);
  return settled;
}

function besideOf(state: GameState, map: string, tile: Tile): Tile | null {
  const found = state.maps[map];
  if (!found) {
    return null;
  }
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ] as const) {
    const spot = { x: tile.x + dx, y: tile.y + dy };
    const taken = [...found.people, ...found.vendors].some(
      (each) => each.tile.x === spot.x && each.tile.y === spot.y,
    );
    if (canWalk(terrainAt(found, spot)) && !taken) {
      return spot;
    }
  }
  return null;
}

function talkTo(state: GameState, map: string, person: string, why: string): GameState {
  const inside = enter(state, map, why);
  const found = inside.maps[map]?.people.find((each) => each.id === person);
  expect(found, `${why}: nobody called ${person} on ${map}`).toBeDefined();
  const spot = found && besideOf(inside, map, found.tile);
  expect(spot, `${why}: no square beside ${found?.name}`).not.toBeNull();
  const fight = inside.fight;
  const standing =
    fight && spot
      ? {
          ...inside,
          fight: {
            ...fight,
            fighters: fight.fighters.map((each, index) =>
              index === 0 ? { ...each, tile: spot } : each,
            ),
          },
        }
      : inside;
  return play(standing, { type: 'talkTo', map, person });
}

function settleDecisions(state: GameState): GameState {
  let next = state;
  for (const due of decisionsDue(next)) {
    const opened = play(next, { type: 'openDecision', decision: due.id });
    expect(opened.decisions[due.id]?.status, `${due.id} does not open by itself`).toBe('open');
    const option = due.options[0]?.id ?? '';
    next = play(
      opened,
      ...Object.keys(opened.characters).map(
        (character): Action => ({ type: 'voteDecision', decision: due.id, character, option }),
      ),
    );
    expect(next.decisions[due.id]?.status, `${due.id} does not close after the votes`).toBe(
      'closed',
    );
  }
  return next;
}

function doStep(state: GameState, questId: string, stepId: string): GameState {
  const quest = state.quests[questId];
  const step = quest?.steps.find((each) => each.id === stepId);
  const why = `${questId} → «${step?.text}»`;
  const check = step?.check;
  expect(check, `${why}: only a master can tick this step`).toBeDefined();
  if (!check || !quest || !step) {
    return state;
  }
  let next = state;
  switch (check.kind) {
    case 'seen': {
      next = enter(next, check.map, why);
      const map = next.maps[check.map];
      expect(
        map && canWalk(terrainAt(map, check.tile)) !== null,
        `${why}: the square is off the map`,
      ).toBe(true);
      if (map) {
        const seen = withExplored(map, new Set([check.tile.y * map.width + check.tile.x]));
        next = { ...next, maps: { ...next.maps, [map.id]: seen } };
      }
      break;
    }
    case 'beaten': {
      const where = Object.values(next.maps).find((map) =>
        map.foes.some((foe) => foe.template === check.template),
      );
      expect(where, `${why}: ${check.template} stands on no map`).toBeDefined();
      next = enter(next, where?.id ?? '', why);
      next = withBeaten(next, [check.template]);
      break;
    }
    case 'talk':
      next = talkTo(next, check.map, check.person, why);
      break;
    case 'reach':
      next = travelTo(next, check.place, why);
      break;
    case 'won':
      next = enter(next, check.map, why);
      next = {
        ...next,
        progress: { ...next.progress, wonMaps: [...next.progress.wonMaps, check.map] },
      };
      break;
  }
  next = settleDecisions(next);
  expect(stepDone(next, quest, step), `${why}: done, but not ticked`).toBe(true);
  return next;
}

describe('the videogame, played alone through chapter 1 (Content)', () => {
  it('can take, follow and hand in every main quest without a master', () => {
    let state: GameState = { ...startedCampaign(), playMode: 'videogame', profile: 'player' };
    const thread = Object.values(state.quests)
      .filter((quest) => quest.main && quest.giver)
      .sort(byMainOrder);
    expect(thread.length).toBeGreaterThan(3);
    for (const quest of thread) {
      const giver = quest.giver;
      if (!giver) {
        continue;
      }
      state = talkTo(state, giver.map, giver.person, `${quest.id} (taking it)`);
      expect(
        questsOffered(state, giver).some((each) => each.id === quest.id),
        `${quest.id}: its giver does not offer it`,
      ).toBe(true);
      state = play(state, { type: 'acceptQuest', quest: quest.id });
      expect(questStatus(state, quest.id), `${quest.id}: cannot be taken`).toBe('active');
      for (const step of quest.steps) {
        state = doStep(state, quest.id, step.id);
      }
      state = talkTo(state, giver.map, giver.person, `${quest.id} (handing it in)`);
      state = play(state, { type: 'completeQuest', quest: quest.id });
      expect(questStatus(state, quest.id), `${quest.id}: cannot be handed in`).toBe('done');
    }
  });
});
