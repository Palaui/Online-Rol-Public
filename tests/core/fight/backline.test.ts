import { describe, expect, it } from 'vitest';
import { scenarioOf, scenarioStart } from '../../../src/content/fightScenarios.ts';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { isBackline } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';

function started(change: (state: GameState) => GameState = (state) => state): GameState {
  const scenario = scenarioOf('fight_goat_meadow');
  const state = scenario && scenarioStart(sampleCampaign(), scenario, 'start');
  if (!state?.fight) {
    throw new Error('no fight');
  }
  return change(state);
}

function backline(state: GameState, id: string): boolean {
  const fighter = (state.fight as Fight).fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === id,
  );
  if (!fighter) {
    throw new Error(`no ${id}`);
  }
  return isBackline(state, fighter);
}

describe('who stays at the back is told by the main weapon (Season 25)', () => {
  it('keeps the archer with a spare spear at the back, as a player would', () => {
    const state = started();
    expect(state.characters.character_lluc?.weapons.map((each) => each?.weapon)).toEqual([
      'weapon_hunting_bow',
      'weapon_shepherd_spear',
    ]);
    expect(backline(state, 'character_lluc')).toBe(true);
    expect(backline(state, 'character_greta')).toBe(true);
    expect(backline(state, 'character_nil')).toBe(false);
    expect(backline(state, 'character_berta')).toBe(false);
  });

  it('puts the same weapons in front when the spear is the main one', () => {
    const swapped = started((state) => {
      const lluc = state.characters.character_lluc;
      if (!lluc) {
        throw new Error('no Lluc');
      }
      const [bow, spear] = lluc.weapons;
      return {
        ...state,
        characters: {
          ...state.characters,
          character_lluc: { ...lluc, weapons: [spear ?? null, bow ?? null] },
        },
      };
    });
    expect(backline(swapped, 'character_lluc')).toBe(false);
  });
});
