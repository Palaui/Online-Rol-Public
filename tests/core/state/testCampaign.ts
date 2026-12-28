import type { SlotArea, SlotRef } from '../../../src/core/character/slots.ts';
import { type Gem, type GemType, PLAIN_SKILL } from '../../../src/core/gems/gems.ts';
import { emptyHome } from '../../../src/core/home/homeLevels.ts';
import { NO_STABLE } from '../../../src/core/mounts/mounts.ts';
import { NOTHING_REVEALED } from '../../../src/core/reveal/reveal.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { emptyChest } from '../../../src/core/state/partyChest.ts';
import { FIRST_MORNING } from '../../../src/core/world/travelTime.ts';
import { emptyWorld } from '../../../src/core/world/worldMap.ts';

export const HERO = 'hero';

function gem(id: string, type: GemType, rarity: number, bonus: Gem['bonus']): Gem {
  return {
    id,
    name: id,
    type,
    rarity,
    description: '',
    bonus,
    extractable: true,
    stride: 'walking',
    casts: null,
    family: null,
    evolutions: [],
    skill: PLAIN_SKILL,
  };
}

export function testCampaign(): GameState {
  const gems = [
    gem('core', 'core', 0, { health: 5, movement: 2, armourClass: 10, initiative: 3 }),
    gem('tough', 'playerPassive', 2, { health: 3 }),
    gem('guard', 'playerPassive', 1, { armourClass: 2 }),
    gem('sharp', 'weaponPassive', 4, { damage: 1 }),
    gem('spin', 'skill', 3, { damage: 2 }),
    gem('coin', 'money', 0, {}),
  ];
  return {
    gems: Object.fromEntries(gems.map((each) => [each.id, each])),
    gemFamilies: {},
    monsterFamilies: {},
    weapons: {
      sword: {
        id: 'sword',
        name: 'sword',
        rarity: 1,
        baseAttack: 3,
        armourClassReduction: 0,
        gemSlots: 2,
        range: 1,
        icon: 'sword',
        evolutions: [],
        gems: [],
      },
    },
    characters: {
      [HERO]: {
        id: HERO,
        name: 'Hero',
        wounds: 0,
        core: { kind: 'gem', gem: 'core' },
        passives: [{ kind: 'gem', gem: 'tough' }, null],
        weapons: [{ kind: 'weapon', weapon: 'sword', gems: [{ kind: 'gem', gem: 'sharp' }, null] }],
        skills: [],
        bank: [{ kind: 'gem', gem: 'guard' }, { kind: 'gem', gem: 'spin' }, null],
      },
    },
    hand: null,
    profile: 'player',
    playMode: 'role',
    selected: HERO,
    monsters: {},
    viewingMonster: null,
    rolls: [],
    maps: {},
    viewingMap: null,
    world: emptyWorld('Món', 16, 16),
    viewingWorld: false,
    places: {},
    paths: {},
    journey: { place: null, time: FIRST_MORNING, shortRests: [] },
    revealed: NOTHING_REVEALED,
    fight: null,
    spoils: [],
    log: [],
    spentUses: {},
    creation: null,
    looks: {},
    progress: { wonMaps: [], completedPlaces: [], beaten: [] },
    quests: {},
    questLog: {},
    rewards: {},
    devices: [],
    questSteps: {},
    scenes: {},
    sceneRun: null,
    scenesDone: [],
    reputation: {},
    decisions: {},
    rollRequests: [],
    notes: [],
    voices: {},
    cart: [null],
    foodBag: [null, null],
    mounts: {},
    stable: NO_STABLE,
    chest: emptyChest(),
    home: emptyHome(),
  };
}

export function slot(area: SlotArea, index: number, gemIndex?: number): SlotRef {
  return { character: HERO, area, index, gemIndex };
}
