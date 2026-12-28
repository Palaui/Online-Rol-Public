import { describe, expect, it } from 'vitest';
import type { Fighter } from '../../src/core/fight/fight.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { machinePlaysFoe } from '../../src/ui/fightActions.ts';
import { startedCampaign } from '../content/startingParty.ts';

const goat = { side: 'foes' } as Fighter;
const hero = { side: 'party' } as Fighter;

describe('a foe the machine plays is not the player’s (confirmation playtest of 2026-11-10)', () => {
  const videogame: GameState = { ...startedCampaign(), profile: 'player', playMode: 'videogame' };

  it('keeps the foe’s bar away from a videogame player', () => {
    expect(machinePlaysFoe(videogame, goat, true, false)).toBe(true);
    expect(machinePlaysFoe(videogame, goat, false, true)).toBe(true);
    expect(machinePlaysFoe(videogame, hero, true, true)).toBe(false);
  });

  it('leaves the foes to a player who plays them by hand offline, and to the master', () => {
    expect(machinePlaysFoe(videogame, goat, false, false)).toBe(false);
    expect(machinePlaysFoe({ ...videogame, profile: 'master' }, goat, true, true)).toBe(false);
    expect(machinePlaysFoe({ ...videogame, playMode: 'role' }, goat, true, true)).toBe(false);
  });
});
