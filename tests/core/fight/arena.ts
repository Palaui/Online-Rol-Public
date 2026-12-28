import { type Gem, PLAIN_SKILL, type Skill } from '../../../src/core/gems/gems.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

export function skillGem(
  id: string,
  type: Gem['type'],
  skill: Partial<Skill>,
  bonus: Gem['bonus'] = {},
): Gem {
  return {
    id,
    name: id,
    type,
    rarity: 1,
    description: '',
    bonus,
    extractable: true,
    stride: 'walking',
    casts: null,
    family: null,
    evolutions: [],
    skill: { ...PLAIN_SKILL, ...skill },
  };
}

export function withSkill(skill: Partial<Skill>, bonus: Gem['bonus'] = {}): GameState {
  const base = arena();
  return { ...base, gems: { ...base.gems, spin: skillGem('spin', 'skill', skill, bonus) } };
}

export function withClaw(
  state: GameState,
  skill: Partial<Skill>,
  bonus: Gem['bonus'] = {},
): GameState {
  const wolf = state.monsters.wolf;
  if (!wolf) {
    throw new Error('no wolf');
  }
  return {
    ...state,
    gems: { ...state.gems, claw: skillGem('claw', 'skill', skill, bonus) },
    monsters: { ...state.monsters, wolf: { ...wolf, skills: [{ kind: 'gem', gem: 'claw' }] } },
  };
}

export function arena(): GameState {
  const base = testCampaign();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('missing hero');
  }
  return {
    ...base,
    profile: 'master',
    gems: {
      ...base.gems,
      ...(base.gems.spin
        ? { spin: { ...base.gems.spin, skill: { ...PLAIN_SKILL, area: 'around' as const } } }
        : {}),
      beast: {
        id: 'beast',
        name: 'beast',
        type: 'core',
        rarity: 1,
        description: '',
        bonus: { health: 4, movement: 3, armourClass: 8, damageReduction: 1, initiative: 1 },
        extractable: true,
        stride: 'walking',
        casts: null,
        family: null,
        evolutions: [],
        skill: PLAIN_SKILL,
      },
    },
    weapons: {
      ...base.weapons,
      bow: {
        id: 'bow',
        name: 'bow',
        rarity: 1,
        baseAttack: 2,
        armourClassReduction: 0,
        gemSlots: 0,
        range: 4,
        icon: 'bow',
        evolutions: [],
        gems: [],
      },
    },
    characters: {
      [HERO]: {
        ...hero,
        weapons: [
          {
            kind: 'weapon',
            weapon: 'sword',
            gems: [
              { kind: 'gem', gem: 'sharp' },
              { kind: 'gem', gem: 'spin' },
            ],
          },
          { kind: 'weapon', weapon: 'bow', gems: [] },
        ],
      },
    },
    monsters: {
      wolf: {
        id: 'wolf',
        name: 'Llop',
        rarity: 1,
        core: { kind: 'gem', gem: 'beast' },
        passives: [],
        weapons: [],
        skills: [],
        bank: [],
        wounds: 0,
        family: null,
        adjust: {},
        size: 1,
        loot: [],
      },
    },
    maps: {
      field: mapFromText('field', {
        name: 'Field',
        rows: ['......', '......', '......', '......', '......'],
      }),
    },
  };
}
