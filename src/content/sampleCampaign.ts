import { STARTING_SLOTS } from '../core/character/newCharacter.ts';
import { emptyHome } from '../core/home/homeLevels.ts';
import { NO_STABLE } from '../core/mounts/mounts.ts';
import { NEW_CHARACTER_NAME } from '../core/online/lobby.ts';
import { NOTHING_REVEALED } from '../core/reveal/reveal.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import { emptyChest } from '../core/state/partyChest.ts';
import { NO_PROGRESS } from '../core/world/progress.ts';
import { FIRST_MORNING } from '../core/world/travelTime.ts';
import { SAMPLE_DECISIONS } from './sampleDecisions.ts';
import { worldContent } from './world.ts';

export const SAMPLE_CHARACTER = 'character_nil';
const FIRST_NEW_CHARACTER = 'character_1';

export function startingCharacter(id: string, name: string, player?: string): Character {
  return {
    id,
    name,
    ...(player === undefined ? {} : { player }),
    wounds: 0,
    core: { kind: 'gem', gem: 'gem_core_wanderer' },
    passives: Array.from({ length: STARTING_SLOTS.passives }, () => null),
    weapons: Array.from({ length: STARTING_SLOTS.weapons }, () => null),
    skills: [],
    bank: Array.from({ length: STARTING_SLOTS.bank }, () => null),
    creating: true,
  };
}

export function sampleCampaign(): GameState {
  return {
    ...worldContent(),
    characters: {
      [SAMPLE_CHARACTER]: startingCharacter(SAMPLE_CHARACTER, 'Nil', 'nil'),
      character_lluc: startingCharacter('character_lluc', 'Lluc', 'lluc'),
      character_greta: startingCharacter('character_greta', 'Greta', 'greta'),
      character_berta: startingCharacter('character_berta', 'Berta', 'berta'),
    },
    hand: null,
    profile: 'player',
    playMode: 'role',
    selected: SAMPLE_CHARACTER,
    viewingMonster: null,
    rolls: [],
    viewingMap: null,
    viewingWorld: false,
    journey: { place: 'place_riudarenes', time: FIRST_MORNING, shortRests: [] },
    revealed: NOTHING_REVEALED,
    fight: null,
    spoils: [],
    log: [],
    spentUses: {},
    progress: NO_PROGRESS,
    questLog: {},
    rewards: {},
    devices: [],
    questSteps: {},
    reputation: {},
    rollRequests: [],
    notes: [],
    voices: {},
    cart: [null],
    foodBag: [{ kind: 'gem', gem: 'gem_food_ration' }, null],
    stable: NO_STABLE,
    chest: emptyChest(),
    home: emptyHome(),
    decisions: Object.fromEntries(SAMPLE_DECISIONS.map((decision) => [decision.id, decision])),
    sceneRun: null,
    scenesDone: [],
  };
}

export function emptyCampaign(): GameState {
  return {
    ...sampleCampaign(),
    characters: {
      [FIRST_NEW_CHARACTER]: startingCharacter(FIRST_NEW_CHARACTER, NEW_CHARACTER_NAME),
    },
    selected: FIRST_NEW_CHARACTER,
  };
}
