import { describe, expect, it } from 'vitest';
import { DONE_STEP, runningStep } from '../../../src/core/scenes/scenes.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { tradeFor } from '../../../src/core/state/shops.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const party = (state: GameState) =>
  Object.values(state.characters)
    .filter((character) => !character.creating && !character.waiting)
    .map((character) => character.id);

function arrivedAt(place: string, mode: 'videogame' | 'role' = 'videogame'): GameState {
  const master = play(startedCampaign(), { type: 'placeParty', place });
  return { ...master, playMode: mode, profile: mode === 'videogame' ? 'player' : 'master' };
}

const everyoneNext = (state: GameState) =>
  play(state, ...party(state).map((character): Action => ({ type: 'sceneNext', character })));

const everyoneRolls = (state: GameState, roll: number) =>
  play(state, ...party(state).map((character): Action => ({ type: 'sceneRoll', character, roll })));

describe('scenes at places without a map (answers 345 A to 351 A)', () => {
  it('start on arrival and wait for every character before going on', () => {
    const state = arrivedAt('place_abandoned_farm');
    expect(state.sceneRun?.step).toBe('arrive');
    const [first] = party(state);
    const one = play(state, { type: 'sceneNext', character: first ?? '' });
    expect(one.sceneRun?.step).toBe('arrive');
    expect(everyoneNext(state).sceneRun?.step).toBe('search');
  });

  it('let everyone roll, and the best roll finds the green coin', () => {
    const searching = everyoneNext(arrivedAt('place_abandoned_farm'));
    const [first, ...rest] = party(searching);
    const mixed = play(
      searching,
      { type: 'sceneRoll', character: first ?? '', roll: 15 },
      ...rest.map((character): Action => ({ type: 'sceneRoll', character, roll: 2 })),
    );
    expect(mixed.sceneRun?.step).toBe('found');
    const coins = mixed.spoils.filter((piece) => piece.kind === 'gem');
    expect(coins.at(-1)).toMatchObject({ gem: 'gem_money_copper' });
    const done = everyoneNext(mixed);
    expect(done.sceneRun).toBeNull();
    expect(done.scenesDone).toContain('scene_abandoned_farm');
  });

  it('give the white coin when every roll fails, and only greet on a later visit', () => {
    const missed = everyoneRolls(everyoneNext(arrivedAt('place_abandoned_farm')), 3);
    expect(missed.sceneRun?.step).toBe('missed');
    const left = everyoneNext(missed);
    const back = play(
      { ...left, profile: 'master' },
      { type: 'placeParty', place: 'place_abandoned_farm' },
    );
    expect(back.sceneRun?.step).toBe(DONE_STEP);
    expect(runningStep(back)?.text).toContain('buit');
  });

  it('let the party vote between answers, waiting on a tie, and the shepherd tells of the hermitage', () => {
    const asked = everyoneNext(arrivedAt('place_shepherd_fold'));
    expect(asked.sceneRun?.step).toBe('ask');
    expect(asked.places.place_hermitage?.discovered).toBe(false);
    const [first, ...rest] = party(asked);
    const voted = play(
      asked,
      { type: 'sceneVote', character: first ?? '', option: 'mountain' },
      ...rest.map((character): Action => ({ type: 'sceneVote', character, option: 'mountain' })),
    );
    expect(voted.sceneRun?.step).toBe('hermitage');
    expect(voted.places.place_hermitage?.discovered).toBe(true);
  });

  it('wait while the votes are tied, until someone changes theirs', () => {
    const asked = everyoneNext(arrivedAt('place_shepherd_fold'));
    const members = party(asked);
    expect(members.length).toBe(4);
    const split = play(
      asked,
      ...members.map(
        (character, index): Action => ({
          type: 'sceneVote',
          character,
          option: ['mountain', 'sheep', 'mountain', 'sheep'][index] ?? 'leave',
        }),
      ),
    );
    expect(split.sceneRun?.step).toBe('ask');
    const changed = play(split, {
      type: 'sceneVote',
      character: members[1] ?? '',
      option: 'mountain',
    });
    expect(changed.sceneRun?.step).toBe('hermitage');
  });

  it('let the master answer for everyone at the table', () => {
    const asked = play(arrivedAt('place_shepherd_fold', 'role'), { type: 'sceneNext' });
    const helped = play(asked, { type: 'sceneVote', option: 'sheep' });
    expect(helped.sceneRun?.step).toBe('help');
    const paid = play(helped, { type: 'sceneNext' });
    expect(paid.sceneRun?.step).toBe('help_2');
    expect(paid.places.place_hermitage?.discovered).toBe(true);
  });

  it('open a shop that stays open on every visit', () => {
    const state = arrivedAt('place_wayside_well');
    const [buyer] = party(state);
    const trade = tradeFor(state, {
      type: 'buyFromVendor',
      character: buyer ?? '',
      vendor: 'vendor_quima',
      item: 0,
    });
    expect(trade).not.toBeNull();
    const left = everyoneNext(state);
    expect(left.scenesDone).not.toContain('scene_wayside_well');
    const back = play(
      { ...left, profile: 'master' },
      { type: 'placeParty', place: 'place_wayside_well' },
    );
    expect(back.sceneRun?.step).toBe('arrive');
  });

  it('heal the whole party at the shrine', () => {
    const hurt = arrivedAt('place_wayside_shrine');
    const wounded: GameState = {
      ...hurt,
      characters: Object.fromEntries(
        Object.entries(hurt.characters).map(([id, character]) => [id, { ...character, wounds: 3 }]),
      ),
    };
    const blessed = play(
      wounded,
      ...party(wounded).map(
        (character): Action => ({ type: 'sceneVote', character, option: 'pray' }),
      ),
    );
    expect(blessed.sceneRun?.step).toBe('blessing');
    expect(Object.values(blessed.characters).every((character) => character.wounds === 0)).toBe(
      true,
    );
  });
});

describe('scenes the master writes (answer 347 A)', () => {
  const master = () => ({ ...startedCampaign(), profile: 'master' as const });
  const farm = (state: GameState) => {
    const scene = state.scenes.scene_abandoned_farm;
    if (!scene) {
      throw new Error('no farm scene');
    }
    return scene;
  };

  it('save a scene that fits, and refuse one pointing at a missing step', () => {
    const state = master();
    const edited = { ...farm(state), steps: farm(state).steps.map((step) => ({ ...step })) };
    const renamed = { ...edited, doneText: 'Res més a fer.' };
    expect(
      play(state, { type: 'saveScene', scene: renamed }).scenes.scene_abandoned_farm?.doneText,
    ).toBe('Res més a fer.');
    const broken = { ...edited, start: 'nowhere' };
    expect(play(state, { type: 'saveScene', scene: broken })).toBe(state);
    const player = { ...state, profile: 'player' as const };
    expect(play(player, { type: 'saveScene', scene: renamed })).toBe(player);
  });

  it('allow one scene per place and delete scenes', () => {
    const state = master();
    const twin = { ...farm(state), id: 'scene_twin' };
    expect(play(state, { type: 'saveScene', scene: twin })).toBe(state);
    const gone = play(state, { type: 'deleteScene', scene: 'scene_abandoned_farm' });
    expect(gone.scenes.scene_abandoned_farm).toBeUndefined();
  });
});

describe('the wandering soul of the graveyard (answers 430 and 516 A)', () => {
  const at = (hour: number): GameState => {
    const base = startedCampaign();
    const timed = { ...base, journey: { ...base.journey, time: hour * 60 } };
    const master = play(timed, { type: 'placeParty', place: 'place_hermitage_graveyard' });
    return { ...master, playMode: 'videogame', profile: 'player' };
  };

  it('only shows up at night', () => {
    expect(at(12).sceneRun).toBeNull();
    expect(at(23).sceneRun?.step).toBe('arrive');
  });

  it('frees Elisenda: everyone gets the look from the other side and the party a blue dust', () => {
    const asked = everyoneNext(at(23));
    expect(asked.sceneRun?.step).toBe('arrive_2');
    const answered = play(
      asked,
      ...party(asked).map(
        (character): Action => ({ type: 'sceneVote', character, option: 'name' }),
      ),
    );
    expect(answered.sceneRun?.step).toBe('elisenda');
    const calming = everyoneNext(answered);
    expect(calming.sceneRun?.step).toBe('calm');
    expect(everyoneRolls(calming, 2).sceneRun?.step).toBe('flicker');
    const freed = everyoneRolls(calming, 18);
    expect(freed.sceneRun?.step).toBe('free');
    for (const character of party(freed)) {
      expect(freed.characters[character]?.owned).toContain('look_face_ghost_eyes');
    }
    expect(freed.spoils.at(-1)).toMatchObject({ gem: 'gem_dust_blue' });
    expect(everyoneNext(freed).scenesDone).toContain('scene_graveyard_soul');
  });
});
