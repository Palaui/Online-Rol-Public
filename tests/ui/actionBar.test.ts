import { describe, expect, it } from 'vitest';
import { scenarioOf, scenarioStart } from '../../src/content/fightScenarios.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { beingOfFighter, type Fight, type Fighter } from '../../src/core/fight/fight.ts';
import type { Character, GameState } from '../../src/core/state/gameState.ts';
import { actionGroups, actionMeta } from '../../src/ui/actionBar.ts';

function nil(): { state: GameState; fight: Fight; fighter: Fighter; being: Character } {
  const scenario = scenarioOf('fight_goat_meadow');
  const state = scenario && scenarioStart(sampleCampaign(), scenario, 'start');
  const fight = state?.fight;
  const fighter = fight?.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === 'character_nil',
  );
  const being = state?.characters.character_nil;
  if (!state || !fight || !fighter || !being) {
    throw new Error('no Nil');
  }
  return { state, fight, fighter, being };
}

describe('the fight action bar (Season 26, answers 823 A and 824 A)', () => {
  it('groups every skill under the weapon it belongs to', () => {
    const { state, fight, fighter, being } = nil();
    const groups = actionGroups(state, fight, fighter, being, null);
    expect(groups.map((group) => group.name)).toEqual(['Maça i escut', 'Espasa curta']);
    expect(groups[0]?.actions.map((action) => action.name)).toEqual(['Atac', 'Envestida d’escut']);
  });

  it('says on each button its uses, reach and damage, and marks the one in hand', () => {
    const { state, fight, fighter, being } = nil();
    const plain = actionGroups(state, fight, fighter, being, null)[0]?.actions[0];
    const groups = actionGroups(state, fight, fighter, being, plain?.choice ?? null);
    const [attack, ...skills] = groups[0]?.actions ?? [];
    expect(attack?.armed).toBe(true);
    expect(attack?.icon).toBe('⚔');
    expect(actionMeta(attack as never)).toMatch(/^abast 1 · \d+ mal$/);
    const [skill] = skills;
    const used = { ...(skill as NonNullable<typeof skill>), uses: { left: 1, most: 3 } };
    expect(actionMeta(used)).toMatch(/^●○○ · abast/);
    expect(attack?.details.length).toBeGreaterThan(0);
  });

  it('gives a charge its run as its reach (table playtest: Envestida d’escut said abast 1)', () => {
    const { state, fight, fighter, being } = nil();
    const charge = actionGroups(state, fight, fighter, being, null)[0]?.actions[1];
    expect(charge?.name).toBe('Envestida d’escut');
    expect(actionMeta(charge as never)).toMatch(/abast 4/);
  });

  it('greys out a skill still waiting, and says how many rounds are left', () => {
    const { state, fight, fighter, being } = nil();
    const skill = actionGroups(state, fight, fighter, being, null)[0]?.actions[1];
    const waiting = {
      ...(skill as NonNullable<typeof skill>),
      wait: 2,
      ready: false,
    };
    expect(actionMeta(waiting)).toMatch(/^⏳ 2 · abast/);
  });
});

describe('a charge after moving (confirmation playtest of 2026-11-10)', () => {
  it('says it only works before moving', () => {
    const { state, fight, fighter, being } = nil();
    const moved = { ...fighter, moved: 1 };
    const charge = actionGroups(state, fight, moved, being, null)[0]?.actions[1];
    expect(charge?.ready).toBe(false);
    expect(actionMeta(charge as never)).toMatch(/^només abans de moure't/);
  });
});

describe('a blow with no power (confirmation playtest: Topada said 0 mal and hit for 1)', () => {
  it('shows the one point every hit takes at least', () => {
    const { state, fight } = nil();
    const goat = fight.fighters.find((each) => each.side === 'foes');
    const being = goat && beingOfFighter(state, goat);
    if (!goat || !being) {
      throw new Error('no goat');
    }
    const actions = actionGroups(state, fight, goat, being, null).flatMap((group) => group.actions);
    const bump = actions.find((action) => action.name === 'Topada');
    expect(actionMeta(bump as never)).toMatch(/· 1 mal$/);
  });
});
