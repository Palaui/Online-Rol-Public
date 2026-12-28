import { describe, expect, it } from 'vitest';
import { referenceParty } from '../../src/content/referenceParty.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { faceStyle, SPECIAL_STYLES } from '../../src/core/character/look.ts';
import { lookProblems } from '../../src/core/character/lookEditing.ts';
import { FREE_PARTS, PERSON_PARTS, type PersonPart } from '../../src/core/character/portrait.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';

const ARENA = 'map_riudarenes_arena';

function keeperOf(state: GameState) {
  const keeper = state.maps[ARENA]?.people.find((person) => person.challenges);
  if (!keeper) {
    throw new Error('no keeper');
  }
  return keeper;
}

describe('the arena of Estanyol (Content 5)', () => {
  it('is a place of its own by Estanyol, which the innkeeper tells of', () => {
    const state = sampleCampaign();
    expect(state.places.place_riudarenes_arena?.maps).toEqual([ARENA]);
    expect(state.maps.map_riudarenes_market?.exits.some((exit) => exit.to === ARENA)).toBe(false);
    expect(state.maps[ARENA]?.exits.map((exit) => exit.to)).toEqual([null]);
    const innkeeper = state.maps.map_riudarenes_market?.people.find(
      (person) => person.id === 'person_innkeeper',
    );
    expect(innkeeper?.reveals).toContain('place_riudarenes_arena');
  });

  it('has ten challenges of known monsters, each with coins and a look of its own', () => {
    const state = sampleCampaign();
    const challenges = keeperOf(state).challenges ?? [];
    expect(challenges).toHaveLength(10);
    for (const challenge of challenges) {
      expect(challenge.monsters.every((group) => group.template in state.monsters)).toBe(true);
      expect(
        challenge.rewards.every((piece) => piece.kind === 'gem' && piece.gem in state.gems),
      ).toBe(true);
      const looks = Object.values(state.looks).filter(
        (look) => look.reward?.kind === 'arena' && look.reward.id === challenge.id,
      );
      expect([challenge.name, looks.length]).toEqual([challenge.name, 1]);
    }
  });

  it('keeps every look sound, the new portrait parts included', () => {
    const state = sampleCampaign();
    for (const look of Object.values(state.looks)) {
      expect([look.name, lookProblems(state, look)]).toEqual([look.name, []]);
    }
  });

  it('puts every look that is not free in the catalogue, so it can be earned or bought', () => {
    const state = sampleCampaign();
    const has = (kind: string, style: string) =>
      Object.values(state.looks).some((look) => look.kind === kind && look.style === style);
    for (const part of Object.keys(PERSON_PARTS) as PersonPart[]) {
      for (const option of PERSON_PARTS[part]) {
        if (!FREE_PARTS[part].includes(option)) {
          expect([part, option, has('face', faceStyle(part, option))]).toEqual([
            part,
            option,
            true,
          ]);
        }
      }
    }
    for (const icon of SPECIAL_STYLES.icon) {
      expect([icon, has('icon', icon)]).toEqual([icon, true]);
    }
    for (const colour of SPECIAL_STYLES.colour) {
      expect([colour, has('colour', colour)]).toEqual([colour, true]);
    }
  });

  it('lets the party take the first challenge beside the keeper', () => {
    const party = referenceParty();
    const keeper = keeperOf(party);
    const exploring = reduce(party, {
      type: 'startFight',
      map: ARENA,
      characters: Object.keys(party.characters),
      monsters: [],
      exploring: true,
    });
    const fight = exploring.fight;
    const hero = fight?.fighters[0];
    if (!fight || !hero || hero.source.kind !== 'character') {
      throw new Error('no fight');
    }
    const beside: GameState = {
      ...exploring,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === hero.id
            ? { ...each, tile: { x: keeper.tile.x + 1, y: keeper.tile.y } }
            : each,
        ),
      },
    };
    const started = reduce(beside, {
      type: 'startChallenge',
      character: hero.source.id,
      person: keeper.id,
      challenge: 'arena_1',
    });
    expect(started.fight?.practice).toBe('arena_1');
    expect(started.fight?.fighters.filter((each) => each.side === 'foes')).toHaveLength(3);
  });
});
