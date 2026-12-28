import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  type CharacterLook,
  FOE_LOOK,
  foeLabel,
  monsterLookFits,
} from '../../../src/core/character/look.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const CROWNED: CharacterLook = {
  icon: 'crown',
  initials: 'RG',
  colour: 'fire',
  frame: 'flames',
  effect: 'embers',
};
const restyle = (state: GameState, look: CharacterLook) =>
  reduce(state, { type: 'setMonsterLook', id: 'monster_wild_goat', look });

describe('monster looks (Screens 2.6)', () => {
  it('lets the master give a monster any icon, colour, frame and effect, and nobody else', () => {
    const master = { ...sampleCampaign(), profile: 'master' as const };
    expect(restyle(master, CROWNED).monsters.monster_wild_goat?.look).toEqual(CROWNED);
    const player = sampleCampaign();
    expect(restyle(player, CROWNED)).toBe(player);
    expect(restyle(master, { ...CROWNED, icon: 'dragon' })).toBe(master);
  });

  it('keeps each copy apart on the map by its number', () => {
    expect(foeLabel(CROWNED, 'Cabra salvatge 2')).toBe('RG2');
    expect(foeLabel(FOE_LOOK, 'Cabra salvatge 2')).toBe('C2');
    expect(foeLabel(FOE_LOOK, 'Boc 1')).toBe('B1');
    expect(foeLabel(FOE_LOOK, 'Engolidor')).toBe('');
  });

  it('gives every sample monster a look that fits', () => {
    const monsters = Object.values(sampleCampaign().monsters);
    expect(monsters.every((monster) => monster.look && monsterLookFits(monster.look))).toBe(true);
  });
});
