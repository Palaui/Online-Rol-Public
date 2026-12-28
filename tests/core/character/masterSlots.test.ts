import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import type { SlotRef } from '../../../src/core/character/slots.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });
const slot = (area: SlotRef['area'], index: number, gemIndex?: number): SlotRef => ({
  character: SAMPLE_CHARACTER,
  area,
  index,
  ...(gemIndex === undefined ? {} : { gemIndex }),
});
const HEART = { kind: 'gem', gem: 'gem_passive_brave_heart' } as const;
const SWORD = { kind: 'weapon', weapon: 'weapon_old_sword', gems: ['gem_skill_sweep'] } as const;

describe('the master edits a slot directly (Screens 2.2)', () => {
  it('puts, replaces and removes a piece without holding it', () => {
    const put = play(master(), { type: 'setSlot', slot: slot('passives', 0), piece: HEART });
    expect(put.characters[SAMPLE_CHARACTER]?.passives[0]).toEqual(HEART);
    expect(put.hand).toBeNull();
    const armed = play(put, { type: 'setSlot', slot: slot('weapons', 0), piece: SWORD });
    expect(armed.characters[SAMPLE_CHARACTER]?.weapons[0]?.gems).toEqual([
      { kind: 'gem', gem: 'gem_skill_sweep' },
    ]);
    const removed = play(armed, { type: 'setSlot', slot: slot('passives', 0), piece: null });
    expect(removed.characters[SAMPLE_CHARACTER]?.passives[0]).toBeNull();
  });

  it('refuses what does not fit, the core taken out, and a player', () => {
    const state = master();
    expect(play(state, { type: 'setSlot', slot: slot('passives', 0), piece: SWORD })).toBe(state);
    expect(play(state, { type: 'setSlot', slot: slot('core', 0), piece: null })).toBe(state);
    const asPlayer = { ...state, profile: 'player' as const };
    expect(play(asPlayer, { type: 'setSlot', slot: slot('bank', 0), piece: HEART })).toBe(asPlayer);
  });

  it('stores a piece in the first free bank slot', () => {
    const put = play(master(), { type: 'setSlot', slot: slot('passives', 1), piece: HEART });
    const stored = play(put, { type: 'stashSlot', slot: slot('passives', 1) });
    const nil = stored.characters[SAMPLE_CHARACTER];
    expect(nil?.passives[1]).toBeNull();
    expect(nil?.bank[0]).toEqual(HEART);
  });

  it('gives and takes the party’s merging devices, also when one is put in a bank', () => {
    const two = play(master(), { type: 'setDevice', copies: 2, owned: true });
    expect(two.devices).toEqual([2]);
    const banked = play(two, {
      type: 'setSlot',
      slot: slot('bank', 0),
      piece: { kind: 'device', copies: 3 },
    });
    expect(banked.devices).toEqual([2]);
    expect(banked.home.earned).toEqual(['forge:1']);
    expect(banked.characters[SAMPLE_CHARACTER]?.bank[0]).toBeNull();
    expect(play(banked, { type: 'setDevice', copies: 2, owned: false }).devices).toEqual([]);
    expect(play(banked, { type: 'setDevice', copies: 3, owned: true })).toBe(banked);
  });
});
