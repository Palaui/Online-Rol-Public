import type { Creation } from '../character/creation.ts';
import type { CharacterLook, Look } from '../character/look.ts';
import type { Decision } from '../decisions/decisions.ts';
import type { Roll } from '../dice/dice.ts';
import type { Family } from '../families/families.ts';
import type { BossRules } from '../fight/boss.ts';
import type { Fight } from '../fight/fight.ts';
import type { Meal } from '../food/hunger.ts';
import type { Gem, Stat, StatBonus, Weapon } from '../gems/gems.ts';
import type { Hone } from '../gems/honing.ts';
import type { Home } from '../home/homeLevels.ts';
import type { LogEntry } from '../log/gameLog.ts';
import type { LootTable } from '../loot/loot.ts';
import type { BattleMap } from '../map/battleMap.ts';
import type { MasterNote, RollRequest } from '../master/requests.ts';
import type { Mount, MountNews, Stable } from '../mounts/mounts.ts';
import type { MasterPrompt } from '../quests/prompts.ts';
import type { PendingReward, Quest, QuestStatus } from '../quests/quests.ts';
import type { Reputation } from '../reputation/reputation.ts';
import type { Revealed } from '../reveal/reveal.ts';
import type { Scene, SceneRun } from '../scenes/scenes.ts';
import type { Voice } from '../talk/voices.ts';
import type { Advice } from '../tutorial/advice.ts';
import type { Tutorial } from '../tutorial/lessons.ts';
import type { Journey } from '../world/journey.ts';
import type { Place, WorldPath } from '../world/places.ts';
import type { Progress } from '../world/progress.ts';
import type { RestReport } from '../world/restReport.ts';
import type { WorldMap } from '../world/worldMap.ts';
import type { PlayMode } from './playMode.ts';

export interface GemPiece {
  readonly kind: 'gem';
  readonly gem: string;
  readonly honed?: Hone;
}

export interface WeaponPiece {
  readonly kind: 'weapon';
  readonly weapon: string;
  readonly gems: readonly (GemPiece | null)[];
  readonly extraSlot?: true;
}

interface DevicePiece {
  readonly kind: 'device';
  readonly copies: number;
}

export type Piece = GemPiece | WeaponPiece | DevicePiece;

export interface Character {
  readonly id: string;
  readonly name: string;
  readonly core: GemPiece | null;
  readonly passives: readonly (GemPiece | null)[];
  readonly weapons: readonly (WeaponPiece | null)[];
  readonly skills: readonly (GemPiece | null)[];
  readonly bank: readonly (Piece | null)[];
  readonly wounds: number;
  readonly fed?: number;
  readonly room?: string;
  readonly rested?: Stat;
  readonly look?: CharacterLook;
  readonly owned?: readonly string[];
  readonly player?: string;
  readonly creating?: boolean;
  readonly waiting?: boolean;
}

export interface Monster extends Character {
  readonly rarity: number;
  readonly family: string | null;
  readonly adjust: StatBonus;
  readonly loot: LootTable;
  readonly size: number;
  readonly boss?: BossRules;
  readonly reveals?: readonly string[];
  readonly vanishes?: number;
  readonly tames?: { readonly mount: string; readonly tier: number };
}

export type Profile = 'master' | 'player';

export interface GameState {
  readonly gems: Readonly<Record<string, Gem>>;
  readonly gemFamilies: Readonly<Record<string, Family>>;
  readonly monsterFamilies: Readonly<Record<string, Family>>;
  readonly weapons: Readonly<Record<string, Weapon>>;
  readonly characters: Readonly<Record<string, Character>>;
  readonly monsters: Readonly<Record<string, Monster>>;
  readonly hand: Piece | null;
  readonly profile: Profile;
  readonly playMode: PlayMode;
  readonly selected: string;
  readonly viewingMonster: string | null;
  readonly rolls: readonly Roll[];
  readonly maps: Readonly<Record<string, BattleMap>>;
  readonly viewingMap: string | null;
  readonly world: WorldMap;
  readonly viewingWorld: boolean;
  readonly places: Readonly<Record<string, Place>>;
  readonly paths: Readonly<Record<string, WorldPath>>;
  readonly journey: Journey;
  readonly revealed: Revealed;
  readonly fight: Fight | null;
  readonly spoils: readonly Piece[];
  readonly log: readonly LogEntry[];
  readonly spentUses: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly restReport?: RestReport;
  readonly progress: Progress;
  readonly creation: Creation | null;
  readonly looks: Readonly<Record<string, Look>>;
  readonly quests: Readonly<Record<string, Quest>>;
  readonly questLog: Readonly<Record<string, QuestStatus>>;
  readonly rewards: Readonly<Record<string, readonly PendingReward[]>>;
  readonly devices: readonly number[];
  readonly questSteps: Readonly<Record<string, readonly string[]>>;
  readonly reputation: Reputation;
  readonly decisions: Readonly<Record<string, Decision>>;
  readonly rollRequests: readonly RollRequest[];
  readonly notes: readonly MasterNote[];
  readonly voices: Readonly<Record<string, Voice>>;
  readonly cart: readonly (Piece | null)[] | null;
  readonly foodBag: readonly (Piece | null)[];
  readonly mounts: Readonly<Record<string, Mount>>;
  readonly stable: Stable;
  readonly chest: readonly (Piece | null)[];
  readonly home: Home;
  readonly scenes: Readonly<Record<string, Scene>>;
  readonly sceneRun: SceneRun | null;
  readonly scenesDone: readonly string[];
  readonly prompts?: readonly MasterPrompt[];
  readonly tutorial?: Tutorial;
  readonly advice?: Advice;
  readonly meal?: Meal;
  readonly mountNews?: MountNews | null;
  readonly marching?: readonly string[];
  readonly coinAccount?: number;
}
