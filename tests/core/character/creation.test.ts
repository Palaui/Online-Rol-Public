import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { characterStats } from '../../../src/core/character/stats.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });
const HEART = 'gem_passive_brave_heart';
const SIX_HEARTS = [HEART, HEART, HEART, HEART, HEART, HEART];

describe('character creation (Mechanics 3.5)', () => {
  it('starts every sample character empty, with six slots and an empty bank', () => {
    const state = sampleCampaign();
    for (const character of Object.values(state.characters)) {
      expect(character.creating).toBe(true);
      expect(character.passives).toEqual([null, null, null, null, null, null]);
      expect(character.weapons.every((weapon) => weapon === null)).toBe(true);
      expect(character.bank.every((piece) => piece === null)).toBe(true);
    }
  });

  it('fills the slots with white gems, the same one as often as wanted, and a weapon with its skill', () => {
    const state = play(sampleCampaign(), {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: 1,
    });
    const aina = state.characters[SAMPLE_CHARACTER];
    expect(aina?.passives).toEqual(SIX_HEARTS.map((gem) => ({ kind: 'gem', gem })));
    expect(aina?.weapons[0]).toEqual({
      kind: 'weapon',
      weapon: 'weapon_hunting_bow',
      gems: [{ kind: 'gem', gem: 'gem_skill_aimed_shot' }],
    });
    expect(aina && characterStats(state, aina).health.value).toBe(5 + 6 * 3);
  });

  it('is only done with every slot and a weapon, and takes nothing outside the list', () => {
    const start = sampleCampaign();
    const done = { type: 'finishCreation', character: SAMPLE_CHARACTER } as const;
    const half = play(start, {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: [HEART, null, null, null, null, null],
      weapon: 0,
    });
    expect(play(half, done)).toBe(half);
    const unarmed = play(start, {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: null,
    });
    expect(play(unarmed, done)).toBe(unarmed);
    for (const passives of [
      ['gem_passive_stone_skin', null, null, null, null, null],
      [HEART, HEART],
    ]) {
      expect(
        play(start, { type: 'chooseStart', character: SAMPLE_CHARACTER, passives, weapon: 0 }),
      ).toBe(start);
    }
    expect(
      play(start, {
        type: 'chooseStart',
        character: SAMPLE_CHARACTER,
        passives: SIX_HEARTS,
        weapon: 9,
      }),
    ).toBe(start);
  });

  it('finishes one character at a time, which then leaves the creator', () => {
    const one = play(sampleCampaign(), {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: 0,
    });
    const done = play(one, { type: 'finishCreation', character: SAMPLE_CHARACTER });
    expect(done.characters[SAMPLE_CHARACTER]?.creating).toBeUndefined();
    expect(done.characters.character_lluc?.creating).toBe(true);
    expect(
      play(done, {
        type: 'chooseStart',
        character: SAMPLE_CHARACTER,
        passives: SIX_HEARTS,
        weapon: 1,
      }),
    ).toBe(done);
  });

  it('lets only the master send a character back to the creator', () => {
    const one = play(sampleCampaign(), {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: 0,
    });
    const done = play(one, { type: 'finishCreation', character: SAMPLE_CHARACTER });
    const back = { type: 'sendToCreation', character: SAMPLE_CHARACTER } as const;
    expect(play(done, back)).toBe(done);
    const sent = play({ ...done, profile: 'master' }, back);
    expect(sent.characters[SAMPLE_CHARACTER]?.creating).toBe(true);
    expect(sent.characters[SAMPLE_CHARACTER]?.passives).toEqual(
      done.characters[SAMPLE_CHARACTER]?.passives,
    );
  });

  it('keeps an unfinished creation in the save, and older saves have none', () => {
    const half = play(sampleCampaign(), {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: 2,
    });
    expect(restoreState(serializeState(half))).toEqual(half);
    const { creation: _, ...older } = half;
    expect(restoreState(JSON.stringify({ version: 47, state: older }))?.creation).toBeNull();
    const before = JSON.stringify({
      version: 52,
      state: {
        ...half,
        creation: { ...half.creation, ready: [] },
        characters: Object.fromEntries(
          Object.entries(half.characters).map(([id, { creating: __, ...character }]) => [
            id,
            character,
          ]),
        ),
      },
    });
    const upgraded = restoreState(before);
    expect(upgraded?.creation).toEqual(half.creation);
    expect(Object.values(upgraded?.characters ?? {}).every((each) => each.creating)).toBe(true);
  });

  it('lets a player build only their own character, and touch no slot until the game starts', () => {
    const player = sampleCampaign();
    const other = play(player, {
      type: 'chooseStart',
      character: 'character_lluc',
      passives: SIX_HEARTS,
      weapon: 0,
    });
    expect(other).toBe(player);
    const built = play(player, {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: 0,
    });
    const touched = play(built, {
      type: 'touchSlot',
      slot: { character: SAMPLE_CHARACTER, area: 'weapons', index: 0 },
    });
    expect(touched).toBe(built);
  });

  it('lets the master redo a character: slots emptied, bank kept, back in the creator', () => {
    const built = play(master(), {
      type: 'chooseStart',
      character: SAMPLE_CHARACTER,
      passives: SIX_HEARTS,
      weapon: 0,
    });
    const done = play(built, { type: 'finishCreation', character: SAMPLE_CHARACTER });
    const nil = done.characters[SAMPLE_CHARACTER];
    if (!nil) {
      throw new Error('missing Nil');
    }
    const rich = {
      ...done,
      characters: {
        ...done.characters,
        [SAMPLE_CHARACTER]: {
          ...nil,
          wounds: 3,
          bank: [{ kind: 'gem' as const, gem: 'gem_money_shard' }, ...nil.bank.slice(1)],
        },
      },
    };
    const reset = { type: 'resetCharacter', character: SAMPLE_CHARACTER } as const;
    const asPlayer = { ...rich, profile: 'player' as const };
    expect(play(asPlayer, reset)).toBe(asPlayer);
    const redone = play(rich, reset).characters[SAMPLE_CHARACTER];
    expect(redone?.creating).toBe(true);
    expect(redone?.passives.every((piece) => piece === null)).toBe(true);
    expect(redone?.weapons.every((piece) => piece === null)).toBe(true);
    expect(redone?.wounds).toBe(0);
    expect(redone?.bank[0]).toEqual({ kind: 'gem', gem: 'gem_money_shard' });
  });
});
