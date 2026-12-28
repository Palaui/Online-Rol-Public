import { reduceCreation } from '../character/creation.ts';
import { withWounds } from '../character/health.ts';
import { lookFits, mayRestyle } from '../character/look.ts';
import { reduceLooks } from '../character/lookEditing.ts';
import { withEarnedLooks } from '../character/lookRewards.ts';
import { reduceMasterSlots } from '../character/masterSlots.ts';
import { withPlayer } from '../character/player.ts';
import { reduceDecisions } from '../decisions/decisions.ts';
import { rollFits, withRoll } from '../dice/dice.ts';
import { reduceFamilies } from '../families/families.ts';
import { currentFighter } from '../fight/fight.ts';
import { withFoodBagged } from '../food/foodBag.ts';
import { withHunger } from '../food/hunger.ts';
import { reduceFood } from '../food/rations.ts';
import { partyHasDevice, withDevicesUnlocked } from '../gems/devices.ts';
import { reduceNextRarity } from '../gems/nextRarity.ts';
import { reduceTiers, TIER_DEVICE } from '../gems/tiers.ts';
import { reduceBedrooms } from '../home/bedrooms.ts';
import { reduceGarden } from '../home/garden.ts';
import { reduceHome } from '../home/home.ts';
import { reduceHomeSleep } from '../home/homeSleep.ts';
import { reduceJewellery } from '../home/jewellery.ts';
import { reduceWorks } from '../home/works.ts';
import { logged } from '../log/gameLog.ts';
import { answerGuidePrompt, withGuidePrompts } from '../master/firstSession.ts';
import { withTableRecommendations } from '../master/recommendations.ts';
import { reduceMaster } from '../master/requests.ts';
import { reduceMounts } from '../mounts/mounts.ts';
import { claimReward } from '../quests/claim.ts';
import { reduceQuests } from '../quests/quests.ts';
import { withRankRewards } from '../reputation/rankRewards.ts';
import { reduceReputation } from '../reputation/reputation.ts';
import { withFoundRevealed } from '../reveal/found.ts';
import { reduceReveal } from '../reveal/reveal.ts';
import { isGameState } from '../save/saveChecks.ts';
import { answerScenePrompt, withScenesAfterQuests } from '../scenes/sceneAfter.ts';
import { reduceScenes } from '../scenes/scenes.ts';
import { reduceVoices } from '../talk/voices.ts';
import { reduceAdvice } from '../tutorial/advice.ts';
import { answerTutorialPrompt, reduceTutorial, withTutorialOffer } from '../tutorial/lessons.ts';
import { withBeatenReveals } from '../world/beatenReveals.ts';
import { innSleepPrice, reduceSleep } from '../world/innSleep.ts';
import { reduceJourney } from '../world/journey.ts';
import { reduceNight } from '../world/night.ts';
import { reducePlaces } from '../world/places.ts';
import { reduceProgress } from '../world/progress.ts';
import { withRestReport } from '../world/restReport.ts';
import { reduceRoads, settledForVideogame } from '../world/roadEncounters.ts';
import { reduceWait } from '../world/tavernWait.ts';
import { reduceVein } from '../world/vein.ts';
import { reduceWeather } from '../world/weather.ts';
import { answerWipePrompt, withSafePlaceRemembered, withWipeAfterLoss } from '../world/wipe.ts';
import type { Action } from './actions.ts';
import { reduceArena } from './arena.ts';
import { withCharacter } from './beings.ts';
import { reduceCart } from './cart.ts';
import { deleteGem, deleteWeapon, saveGem, saveWeapon } from './catalogue.ts';
import { reduceCoinExchange } from './coinExchange.ts';
import { type FightAction, reduceFight } from './fights.ts';
import type { GameState } from './gameState.ts';
import { reduceGiving } from './giving.ts';
import { reduceHealers } from './healers.ts';
import { reduceJewellers, withRentedDevice } from './jewellers.ts';
import { createCharacter, giveLoot } from './loot.ts';
import { reduceMaps } from './maps.ts';
import { reduceMarching } from './marching.ts';
import { merge } from './merges.ts';
import { reduceMonsters } from './monsters.ts';
import { reduceChest } from './partyChest.ts';
import { newPieceFor } from './pieces.ts';
import {
  actsFor,
  directs,
  mayChangeMode,
  PLAY_MODES,
  profileFor,
  withPlayMode,
} from './playMode.ts';
import { mayRoam, roams } from './roam.ts';
import { reduceShops } from './shops.ts';
import { changeSlots, grow, growsThere, moveSlot, shrink, touchSlot } from './slotActions.ts';
import { reduceSpoils } from './spoils.ts';
import { reduceWorld } from './world.ts';

function reduced(state: GameState, action: Action, simulated: boolean): GameState {
  const after = withEarnedLooks(
    state,
    followedUp(
      state,
      withRankRewards(state, withBeatenReveals(state, reduceAction(state, action), action)),
      action,
      simulated,
    ),
    action,
  );
  return withDevicesUnlocked(
    withFoundRevealed(state, simulated ? after : logged(state, after, action)),
  );
}

export function reduce(state: GameState, action: Action): GameState {
  return reduced(state, action, false);
}

export function reduceSimulated(state: GameState, action: Action): GameState {
  return reduced(state, action, true);
}

type FollowUp = (before: GameState, after: GameState) => GameState;

const FOLLOW_UPS: readonly FollowUp[] = [
  withScenesAfterQuests,
  withTutorialOffer,
  withGuidePrompts,
  withWipeAfterLoss,
  withSafePlaceRemembered,
  withHunger,
  withTableRecommendations,
];

const MASTER_ONLY: readonly FollowUp[] = [withGuidePrompts, withTableRecommendations];

const SIMULATED_FOLLOW_UPS = FOLLOW_UPS.filter((follow) => !MASTER_ONLY.includes(follow));

function followedUp(
  before: GameState,
  after: GameState,
  action: Action,
  simulated: boolean,
): GameState {
  if (action.type === 'startNewGame') {
    return after;
  }
  const bagged = withFoodBagged(before, after, action.type);
  const follows = simulated ? SIMULATED_FOLLOW_UPS : FOLLOW_UPS;
  return bagged === before
    ? before
    : follows.reduce<GameState>((state, follow) => follow(before, state), bagged);
}

function reduceAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'touchSlot':
      return touchSlot(state, action.slot);
    case 'nextRarity':
      return reduceNextRarity(state, action);
    case 'moveSlot':
      return moveSlot(state, action.from, action.to);
    case 'addSlot':
      return growsThere(state, action.character, action.area)
        ? changeSlots(state, action.character, (character) => grow(character, action.area))
        : state;
    case 'removeSlot':
      return changeSlots(state, action.character, (character) => shrink(character, action.area));
    case 'takeNew': {
      const piece = state.profile === 'master' && !state.hand && newPieceFor(state, action.piece);
      return piece ? { ...state, hand: piece } : state;
    }
    case 'setSlot':
    case 'stashSlot':
    case 'setDevice':
      return reduceMasterSlots(state, action);
    case 'discardHand':
      return state.profile === 'master' ? { ...state, hand: null } : state;
    case 'startNewGame':
      return mayChangeMode(state) && isGameState(action.fresh) && PLAY_MODES.includes(action.mode)
        ? { ...action.fresh, playMode: action.mode, profile: profileFor(action.mode) }
        : state;
    case 'setPlayMode':
      return settledForVideogame(withPlayMode(state, action.mode), reduce);
    case 'chooseStart':
    case 'finishCreation':
    case 'sendToCreation':
    case 'resetCharacter':
    case 'admitCharacter':
    case 'admitEveryone':
      return reduceCreation(state, action);
    case 'saveDecision':
    case 'deleteDecision':
    case 'openDecision':
    case 'voteDecision':
    case 'closeDecision':
      return reduceDecisions(state, action);
    case 'sceneNext':
    case 'sceneVote':
    case 'sceneRoll':
    case 'startScene':
    case 'leaveScene':
    case 'saveScene':
    case 'deleteScene':
      return reduceScenes(state, action);
    case 'shiftReputation':
    case 'setReputation':
      return reduceReputation(state, action);
    case 'answerPrompt':
      return (
        answerWipePrompt(state, action.prompt, action.accept) ??
        answerGuidePrompt(state, action.prompt, action.accept) ??
        answerTutorialPrompt(state, action.prompt, action.accept) ??
        answerScenePrompt(state, action.prompt, action.accept) ??
        reduceQuests(state, action)
      );
    case 'acceptQuest':
    case 'completeQuest':
    case 'talkTo':
    case 'expireReward':
    case 'saveQuest':
    case 'deleteQuest':
    case 'tickQuestStep':
      return reduceQuests(state, action);
    case 'claimReward':
      return claimReward(state, action);
    case 'saveLook':
    case 'deleteLook':
    case 'grantLook':
      return reduceLooks(state, action);
    case 'setProfile':
      if (state.playMode === 'videogame') {
        return state;
      }
      return {
        ...state,
        profile: action.profile,
        viewingMonster: action.profile === 'master' ? state.viewingMonster : null,
        viewingMap: action.profile === 'master' ? state.viewingMap : null,
      };
    case 'startFight':
    case 'beginCombat':
    case 'rollInitiative':
    case 'moveFighter':
    case 'undoStep':
    case 'attack':
    case 'turnFighter':
    case 'announceAttack':
    case 'useSecret':
    case 'disarmTrap':
    case 'useDevice':
    case 'leaveChoice':
    case 'readMark':
    case 'takeExit':
    case 'revealFoe':
    case 'endTurn':
    case 'endFight':
    case 'endEncounter':
      return mayPlay(state, action) ? reduceFight(state, action) : state;
    case 'paintWorld':
    case 'importWorld':
    case 'addRiver':
    case 'deleteRiver':
    case 'generateRivers':
      return state.profile === 'master' ? reduceWorld(state, action) : state;
    case 'addPlace':
    case 'savePlace':
    case 'deletePlace':
    case 'addPath':
    case 'savePath':
    case 'deletePath':
    case 'revealZone':
    case 'linkPlaceMap':
    case 'generatePlaceMap':
      return state.profile === 'master' ? reducePlaces(state, action) : state;
    case 'revealPiece':
    case 'revealFamily':
      return state.profile === 'master' ? reduceReveal(state, action) : state;
    case 'rest': {
      if (!directs(state)) {
        return state;
      }
      const rested = settledForVideogame(reduceJourney(state, action), reduce);
      return withRestReport(state, rested, action.rest);
    }
    case 'setWeather':
      return reduceWeather(state, action);
    case 'placeParty':
    case 'travel':
    case 'travelTo':
      return directs(state) ? settledForVideogame(reduceJourney(state, action), reduce) : state;
    case 'routeChoice':
    case 'proposeTravel':
    case 'travelVote':
      return settledForVideogame(reduceJourney(state, action), reduce);
    case 'viewWorld':
      return reduceWorld(state, action);
    case 'createMap':
    case 'importMap':
    case 'paintTile':
    case 'placeFoe':
    case 'placeSecret':
    case 'linkSecret':
    case 'writeMark':
    case 'teachBook':
    case 'revealSecret':
    case 'renameMap':
    case 'forgetMap':
    case 'styleMap':
    case 'roamMap':
    case 'shelterMap':
    case 'roadMap':
    case 'setBelow':
    case 'placeVendor':
    case 'saveVendor':
    case 'removeVendor':
    case 'placePerson':
    case 'savePerson':
    case 'removePerson':
    case 'saveChest':
    case 'openChest':
    case 'placeExit':
    case 'placeProp':
    case 'linkExit':
    case 'hideExit':
    case 'removeExit':
    case 'veinExit':
    case 'saveDecor':
    case 'addDecor':
    case 'paintFloor':
    case 'removeDecor':
    case 'stackDecor':
    case 'deleteMap':
    case 'viewMap':
      return state.profile === 'master' ? reduceMaps(state, action) : state;
    case 'markMapWon':
    case 'markPlaceCompleted':
      return state.profile === 'master' ? reduceProgress(state, action) : state;
    case 'buyFromVendor':
    case 'sellToVendor':
      return reduceShops(state, action);
    case 'healAtPerson':
      return reduceHealers(state, action);
    case 'startChallenge':
      return reduceArena(state, action);
    case 'unfixGem':
      return reduceJewellers(state, action);
    case 'mergeCoins':
    case 'splitCoin':
    case 'depositCoins':
    case 'withdrawCoins':
      return reduceCoinExchange(state, action);
    case 'createMonster':
    case 'saveLoot':
    case 'saveMonster':
    case 'duplicateMonster':
    case 'deleteMonster':
    case 'viewMonster':
    case 'setMonsterLook':
      return state.profile === 'master' ? reduceMonsters(state, action) : state;
    case 'saveFamily':
    case 'deleteFamily':
      return state.profile === 'master' ? reduceFamilies(state, action) : state;
    case 'saveGem':
      return saveGem(state, action.gem, action.id);
    case 'saveWeapon':
      return saveWeapon(state, action.weapon, action.id);
    case 'merge':
      return merge(state, action);
    case 'hurt':
    case 'healFully': {
      const character = state.characters[action.character];
      if (state.profile !== 'master' || !character) {
        return state;
      }
      const change = action.type === 'hurt' ? action.amount : -character.wounds;
      return Number.isInteger(change)
        ? withCharacter(state, withWounds(state, character, change))
        : state;
    }
    case 'roll':
      return rollFits(action.roll)
        ? { ...state, rolls: withRoll(state.rolls, action.roll) }
        : state;
    case 'waylay':
    case 'meetOnRoad':
    case 'quietRoads':
      return reduceRoads(state, action, reduce);
    case 'nightRumour':
      return reduceNight(state, action);
    case 'waitUntil':
      return withRestReport(state, reduceWait(state, action), 'wait');
    case 'sleepAtInn':
      return withRestReport(state, reduceSleep(state, action), 'sleep', {
        price: innSleepPrice(state),
        payer: action.character,
      });
    case 'sleepAtHome':
      return withRestReport(state, reduceHomeSleep(state, action), 'home');
    case 'stowInCart':
    case 'takeFromCart':
      return reduceCart(state, action);
    case 'stowInChest':
    case 'takeFromChest':
      return reduceChest(state, action);
    case 'rideMount':
    case 'mountNewsSeen':
    case 'saveMount':
      return reduceMounts(state, action);
    case 'shutVein':
      return reduceVein(state, action);
    case 'buildHome':
    case 'earnHome':
    case 'setHomeLevel':
      return reduceHome(state, action);
    case 'startWork':
    case 'collectWork':
      return reduceWorks(state, action);
    case 'pickFlower':
      return reduceGarden(state, action);
    case 'unfixAtHome':
    case 'craftLook':
      return reduceJewellery(state, action);
    case 'setBedroom':
    case 'setRoomStyle':
      return reduceBedrooms(state, action);
    case 'dismantle':
      return reduceTiers(state, action);
    case 'tierUp':
      return action.rent && !partyHasDevice(state, TIER_DEVICE)
        ? withRentedDevice(state, action.slot.character, action.rent, TIER_DEVICE, (rented) =>
            reduceTiers(rented, { ...action, rent: undefined }),
          )
        : reduceTiers(state, action);
    case 'lessonSeen':
      return reduceTutorial(state, action);
    case 'adviceSeen':
      return reduceAdvice(state, action);
    case 'eatFood':
    case 'buyRation':
      return reduceFood(state, action);
    case 'showVoice':
    case 'sayNow':
      return reduceVoices(state, action);
    case 'askRoll':
    case 'answerRoll':
    case 'closeRoll':
    case 'sendNote':
    case 'deleteNote':
      return reduceMaster(state, action);
    case 'takeSpoil':
    case 'equipSpoil':
    case 'placeSpoil':
    case 'useSpoil':
    case 'dropFromBank':
      return reduceSpoils(state, action, reduce);
    case 'givePiece':
      return reduceGiving(state, action);
    case 'moveInMarch':
      return reduceMarching(state, action);
    case 'giveLoot':
      return giveLoot(state, action.character, action.pieces);
    case 'deleteGem':
      return deleteGem(state, action.id);
    case 'deleteWeapon':
      return deleteWeapon(state, action.id);
    case 'createCharacter':
      return createCharacter(state, action.character);
    case 'setLook': {
      const character = state.characters[action.character];
      return character &&
        mayRestyle(state, character.id) &&
        lookFits(state, character, action.look, action.name)
        ? withCharacter(state, { ...character, name: action.name.trim(), look: action.look })
        : state;
    }
    case 'setPlayer':
      return withPlayer(state, action.character, action.player);
    case 'selectCharacter':
      return action.id in state.characters && action.id !== state.selected
        ? { ...state, selected: action.id }
        : state;
  }
}

function mayPlay(state: GameState, action: FightAction): boolean {
  if (state.profile === 'master') {
    return true;
  }
  const fight = state.fight;
  const current = fight ? currentFighter(fight) : undefined;
  const ownTurn = fight !== null && current !== undefined && actsFor(state, fight, current);
  const directing = state.playMode === 'videogame';
  const roamsAs = (id: string) => {
    const fighter = fight?.fighters.find((each) => each.id === id);
    return (
      fight !== null &&
      fighter !== undefined &&
      mayRoam(state, fight, id) &&
      actsFor(state, fight, fighter)
    );
  };
  const acts = (id: string) =>
    fight !== null && roams(state, fight) ? roamsAs(id) : ownTurn && id === current?.id;
  switch (action.type) {
    case 'startFight':
      return directing && action.exploring === true;
    case 'beginCombat':
    case 'rollInitiative':
    case 'endFight':
    case 'endEncounter':
      return directing;
    case 'moveFighter':
      return !action.free && acts(action.fighter);
    case 'attack':
      return fight?.exploring ? acts(action.fighter) : ownTurn && action.fighter === current?.id;
    case 'useDevice':
    case 'announceAttack':
      return ownTurn && action.fighter === current?.id;
    case 'turnFighter':
    case 'useSecret':
    case 'disarmTrap':
    case 'takeExit':
      return acts(action.fighter);
    case 'readMark': {
      const reader = fight?.fighters.find((each) => each.id === action.fighter);
      return fight !== null && reader !== undefined && actsFor(state, fight, reader);
    }
    case 'leaveChoice':
      return action.character === state.selected;
    case 'undoStep':
    case 'endTurn':
      return ownTurn && (action.type === 'endTurn' || action.fighter === current?.id);
    default:
      return false;
  }
}
