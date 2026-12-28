import type { CreationAction } from '../character/creation.ts';
import type { CharacterLook } from '../character/look.ts';
import type { LookAction } from '../character/lookEditing.ts';
import type { MasterSlotAction } from '../character/masterSlots.ts';
import type { CharacterDraft } from '../character/newCharacter.ts';
import type { SlotRef } from '../character/slots.ts';
import type { DecisionAction } from '../decisions/decisions.ts';
import type { Roll } from '../dice/dice.ts';
import type { FamilyAction } from '../families/families.ts';
import type { FoodAction } from '../food/rations.ts';
import type { GemDraft, WeaponDraft } from '../gems/editing.ts';
import type { MergeSpot } from '../gems/merging.ts';
import type { NextRarityAction } from '../gems/nextRarity.ts';
import type { TierAction } from '../gems/tiers.ts';
import type { BedroomAction } from '../home/bedrooms.ts';
import type { GardenAction } from '../home/garden.ts';
import type { HomeAction } from '../home/home.ts';
import type { HomeSleepAction } from '../home/homeSleep.ts';
import type { JewelleryAction } from '../home/jewellery.ts';
import type { WorkAction } from '../home/works.ts';
import type { MasterAction } from '../master/requests.ts';
import type { MountAction } from '../mounts/mounts.ts';
import type { ClaimAction } from '../quests/claim.ts';
import type { QuestAction } from '../quests/quests.ts';
import type { ReputationAction } from '../reputation/reputation.ts';
import type { RevealAction } from '../reveal/reveal.ts';
import type { SceneAction } from '../scenes/scenes.ts';
import type { VoiceAction } from '../talk/voices.ts';
import type { AdviceAction } from '../tutorial/advice.ts';
import type { TutorialAction } from '../tutorial/lessons.ts';
import type { SleepAction } from '../world/innSleep.ts';
import type { JourneyAction } from '../world/journey.ts';
import type { NightAction } from '../world/night.ts';
import type { PlaceAction } from '../world/places.ts';
import type { ProgressAction } from '../world/progress.ts';
import type { RoadAction } from '../world/roadEncounters.ts';
import type { WaitAction } from '../world/tavernWait.ts';
import type { VeinAction } from '../world/vein.ts';
import type { WeatherAction } from '../world/weather.ts';
import type { ArenaAction } from './arena.ts';
import type { CartAction } from './cart.ts';
import type { CoinExchangeAction } from './coinExchange.ts';
import type { FightAction } from './fights.ts';
import type { GameState, Profile } from './gameState.ts';
import type { GiveAction } from './giving.ts';
import type { HealAction } from './healers.ts';
import type { JewellerAction } from './jewellers.ts';
import type { MapAction } from './maps.ts';
import type { MarchingAction } from './marching.ts';
import type { MonsterAction } from './monsters.ts';
import type { ChestAction } from './partyChest.ts';
import type { PlayMode } from './playMode.ts';
import type { ShopAction } from './shops.ts';
import type { SpoilsAction } from './spoils.ts';
import type { WorldAction } from './world.ts';

export type GrowingArea = 'passives' | 'weapons' | 'skills' | 'bank';

export type NewPiece =
  | { readonly kind: 'gem'; readonly gem: string }
  | { readonly kind: 'weapon'; readonly weapon: string; readonly gems?: readonly string[] }
  | { readonly kind: 'device'; readonly copies: number };

export type Action =
  | { readonly type: 'touchSlot'; readonly slot: SlotRef }
  | { readonly type: 'moveSlot'; readonly from: SlotRef; readonly to: SlotRef }
  | { readonly type: 'addSlot'; readonly character: string; readonly area: GrowingArea }
  | { readonly type: 'removeSlot'; readonly character: string; readonly area: GrowingArea }
  | { readonly type: 'takeNew'; readonly piece: NewPiece }
  | { readonly type: 'discardHand' }
  | { readonly type: 'setProfile'; readonly profile: Profile }
  | { readonly type: 'startNewGame'; readonly fresh: GameState; readonly mode: PlayMode }
  | { readonly type: 'setPlayMode'; readonly mode: PlayMode }
  | { readonly type: 'saveGem'; readonly gem: GemDraft; readonly id?: string }
  | { readonly type: 'saveWeapon'; readonly weapon: WeaponDraft; readonly id?: string }
  | { readonly type: 'createCharacter'; readonly character: CharacterDraft }
  | { readonly type: 'selectCharacter'; readonly id: string }
  | { readonly type: 'setPlayer'; readonly character: string; readonly player: string | null }
  | {
      readonly type: 'setLook';
      readonly character: string;
      readonly name: string;
      readonly look: CharacterLook;
    }
  | { readonly type: 'deleteGem'; readonly id: string }
  | { readonly type: 'deleteWeapon'; readonly id: string }
  | {
      readonly type: 'merge';
      readonly character: string;
      readonly slots: readonly MergeSpot[];
      readonly rent?: string;
      readonly face: number;
      readonly at: number;
      readonly reason: string;
    }
  | { readonly type: 'giveLoot'; readonly character: string; readonly pieces: readonly NewPiece[] }
  | SpoilsAction
  | MasterAction
  | CartAction
  | ChestAction
  | HomeAction
  | WorkAction
  | GardenAction
  | JewelleryAction
  | BedroomAction
  | WaitAction
  | SleepAction
  | HomeSleepAction
  | RoadAction
  | WeatherAction
  | VeinAction
  | NightAction
  | TierAction
  | VoiceAction
  | TutorialAction
  | AdviceAction
  | FoodAction
  | MountAction
  | GiveAction
  | MarchingAction
  | ArenaAction
  | { readonly type: 'roll'; readonly roll: Roll }
  | { readonly type: 'hurt'; readonly character: string; readonly amount: number }
  | { readonly type: 'healFully'; readonly character: string }
  | CreationAction
  | MasterSlotAction
  | QuestAction
  | ReputationAction
  | DecisionAction
  | SceneAction
  | ClaimAction
  | LookAction
  | MonsterAction
  | NextRarityAction
  | FamilyAction
  | MapAction
  | ShopAction
  | HealAction
  | JewellerAction
  | CoinExchangeAction
  | ProgressAction
  | WorldAction
  | PlaceAction
  | JourneyAction
  | RevealAction
  | FightAction;
