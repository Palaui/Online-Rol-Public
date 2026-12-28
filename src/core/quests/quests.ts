import { exploredMap, exploringBeside } from '../fight/reach.ts';
import { peopleAbout } from '../map/hours.ts';
import {
  LONGEST_SAYING,
  laterSaying,
  type Person,
  personOn,
  type QuestHolds,
} from '../map/people.ts';
import {
  guildGain,
  LAST_GUILD_RANK,
  partyGuildRank,
  type ReputationShift,
  shiftFits,
  withReputationShift,
} from '../reputation/reputation.ts';
import type { NewPiece } from '../state/actions.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { newPieceFor } from '../state/pieces.ts';
import { withPlacesFound } from '../world/discovery.ts';
import { promptsOf, withPrompt } from './prompts.ts';
import {
  allStepsDone,
  MOST_QUEST_STEPS,
  type QuestStep,
  type StepCheck,
  stepDone,
  stepFits,
  withMet,
  withStepTicked,
} from './steps.ts';

export interface QuestRewards {
  readonly simple: readonly NewPiece[];
  readonly choices: readonly (readonly NewPiece[])[];
}

interface QuestGiver {
  readonly map: string;
  readonly person: string;
}

export interface MainOrder {
  readonly chapter: number;
  readonly order: number;
}

export interface Quest {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly giver: QuestGiver | null;
  readonly reveals: readonly string[];
  readonly rewards: QuestRewards;
  readonly steps: readonly QuestStep[];
  readonly reputation?: ReputationShift;
  readonly main?: MainOrder;
  readonly guild?: number;
  readonly requires?: readonly string[];
  readonly thanks?: string;
}

export type QuestStatus = 'active' | 'done';

export interface PendingReward {
  readonly quest: string;
  readonly simple: readonly Piece[];
  readonly choices: readonly (readonly Piece[])[];
}

export const LONGEST_QUEST_NAME = 40;
export const LONGEST_QUEST_DESCRIPTION = 1000;
export const MOST_REWARD_PIECES = 9;
export const MOST_REWARD_CHOICES = 4;
export const MOST_REQUIRED_QUESTS = 4;
export const LAST_MAIN_NUMBER = 99;

export type QuestAction =
  | { readonly type: 'acceptQuest'; readonly quest: string }
  | { readonly type: 'completeQuest'; readonly quest: string }
  | { readonly type: 'talkTo'; readonly map: string; readonly person: string }
  | { readonly type: 'answerPrompt'; readonly prompt: string; readonly accept: boolean }
  | { readonly type: 'expireReward'; readonly character: string; readonly quest: string }
  | { readonly type: 'saveQuest'; readonly quest: Quest }
  | { readonly type: 'deleteQuest'; readonly id: string }
  | {
      readonly type: 'tickQuestStep';
      readonly quest: string;
      readonly step: string;
      readonly done: boolean;
    };

export function questStatus(state: GameState, id: string): QuestStatus | null {
  return state.questLog[id] ?? null;
}

function isBoard(state: GameState, map: string, person: string): boolean {
  return personOn(state, map, person)?.trade === 'board';
}

export function isGuildQuest(quest: Quest): boolean {
  return quest.guild !== undefined;
}

function questsBy(state: GameState, giver: QuestGiver): Quest[] {
  const board = isBoard(state, giver.map, giver.person);
  return Object.values(state.quests).filter((quest) =>
    board
      ? isGuildQuest(quest)
      : quest.giver?.map === giver.map && quest.giver.person === giver.person,
  );
}

export function guildOpen(state: GameState, quest: Quest): boolean {
  return quest.guild === undefined || quest.guild <= partyGuildRank(state);
}

export function guildWorkAbove(state: GameState): boolean {
  return Object.values(state.quests).some(
    (quest) => quest.guild !== undefined && quest.guild > partyGuildRank(state),
  );
}

export function guildReward(state: GameState, quest: Quest): number {
  return quest.guild === undefined ? 0 : guildGain(partyGuildRank(state), quest.guild);
}

export function questsMissing(state: GameState, quest: Quest): Quest[] {
  return (quest.requires ?? []).flatMap((id) => {
    const required = state.quests[id];
    return required && questStatus(state, id) !== 'done' ? [required] : [];
  });
}

export function questUnlocked(state: GameState, quest: Quest): boolean {
  return questsMissing(state, quest).length === 0 && guildOpen(state, quest);
}

export function isWaiting(state: GameState, map: string, person: string): boolean {
  const theirs = questsBy(state, { map, person }).filter(
    (quest) => questStatus(state, quest.id) !== 'done',
  );
  return (
    theirs.length > 0 &&
    theirs.every((quest) => questStatus(state, quest.id) === null && !questUnlocked(state, quest))
  );
}

function questHolds(state: GameState): QuestHolds {
  return (questId, stepId) => {
    if (stepId === undefined) {
      return state.questLog[questId] === 'done';
    }
    const quest = state.quests[questId];
    if (!quest || questStatus(state, questId) !== 'active') {
      return false;
    }
    const at = quest.steps.findIndex((step) => step.id === stepId);
    const step = quest.steps[at];
    return (
      step !== undefined &&
      !stepDone(state, quest, step) &&
      quest.steps.slice(0, at).every((before) => stepDone(state, quest, before))
    );
  };
}

export function sayingOf(state: GameState, map: string, person: Person): string | undefined {
  const says = laterSaying(state, person, questHolds(state)) ?? person.says;
  return isWaiting(state, map, person.id) ? (person.waits ?? says) : says;
}

export function questsOffered(state: GameState, giver: QuestGiver): Quest[] {
  return questsBy(state, giver).filter(
    (quest) =>
      state.profile === 'master' ||
      questStatus(state, quest.id) !== null ||
      questUnlocked(state, quest),
  );
}

function mainRank(quest: Quest): number {
  return quest.main ? quest.main.chapter * (LAST_MAIN_NUMBER + 1) + quest.main.order : 0;
}

export function byMainOrder(a: Quest, b: Quest): number {
  return mainRank(a) - mainRank(b) || a.name.localeCompare(b.name, 'ca');
}

export function currentMainQuest(state: GameState): Quest | null {
  return (
    Object.values(state.quests)
      .filter((quest) => quest.main && questStatus(state, quest.id) === 'active')
      .sort(byMainOrder)[0] ?? null
  );
}

export function rewardsOf(state: GameState, character: string): readonly PendingReward[] {
  return state.rewards[character] ?? [];
}

function made(state: GameState, pieces: readonly NewPiece[]): Piece[] {
  return pieces.flatMap((piece) => {
    const built = newPieceFor(state, piece);
    return built ? [built] : [];
  });
}

function guildFits(guild: number | undefined): boolean {
  return guild === undefined || (Number.isInteger(guild) && guild >= 0 && guild <= LAST_GUILD_RANK);
}

function mainFits(main: MainOrder | undefined): boolean {
  return (
    main === undefined ||
    [main.chapter, main.order].every(
      (number) => Number.isInteger(number) && number >= 1 && number <= LAST_MAIN_NUMBER,
    )
  );
}

export function questFits(state: GameState, quest: Quest): boolean {
  const name = quest.name.trim();
  const pieces = [...quest.rewards.simple, ...quest.rewards.choices.flat()];
  return (
    name.length > 0 &&
    name.length <= LONGEST_QUEST_NAME &&
    quest.description.length <= LONGEST_QUEST_DESCRIPTION &&
    (quest.thanks === undefined || quest.thanks.length <= LONGEST_SAYING) &&
    quest.rewards.simple.length <= MOST_REWARD_PIECES &&
    quest.rewards.choices.length <= MOST_REWARD_CHOICES &&
    quest.rewards.choices.every((choice) => choice.length <= MOST_REWARD_PIECES) &&
    pieces.every((piece) => newPieceFor(state, piece) !== null) &&
    quest.reveals.every((place) => place in state.places) &&
    quest.steps.length <= MOST_QUEST_STEPS &&
    shiftFits(quest.reputation ?? {}) &&
    new Set(quest.steps.map((step) => step.id)).size === quest.steps.length &&
    quest.steps.every((step) => stepFits(state, step)) &&
    mainFits(quest.main) &&
    guildFits(quest.guild) &&
    (quest.guild === undefined || quest.main === undefined) &&
    (quest.requires ?? []).length <= MOST_REQUIRED_QUESTS &&
    (quest.requires ?? []).every((id) => id !== quest.id && id in state.quests) &&
    (quest.giver === null ||
      (state.maps[quest.giver.map]?.people.some((person) => person.id === quest.giver?.person) ??
        false))
  );
}

function accept(state: GameState, id: string): GameState {
  const quest = state.quests[id];
  if (
    !quest ||
    questStatus(state, id) !== null ||
    (state.profile !== 'master' && !questUnlocked(state, quest))
  ) {
    return state;
  }
  return withPlacesFound(
    { ...state, questLog: { ...state.questLog, [id]: 'active' } },
    quest.reveals,
  );
}

function deliveryPoints(state: GameState, quest: Quest): string[] {
  const map = exploredMap(state);
  if (!map) {
    return [];
  }
  if (isGuildQuest(quest)) {
    return map.people.filter((person) => person.trade === 'board').map((person) => person.id);
  }
  return quest.giver?.map === map.id ? [quest.giver.person] : [];
}

export function deliverable(state: GameState, quest: Quest): boolean {
  return (
    state.playMode === 'videogame' &&
    questReady(state, quest) &&
    deliveryPoints(state, quest).some((person) =>
      Object.keys(state.characters).some((character) => giverWithin(state, character, person)),
    )
  );
}

function complete(state: GameState, id: string): GameState {
  const quest = state.quests[id];
  if (
    !quest ||
    questStatus(state, id) === 'done' ||
    (state.profile !== 'master' && !deliverable(state, quest))
  ) {
    return state;
  }
  const reward = (): PendingReward => ({
    quest: id,
    simple: made(state, quest.rewards.simple),
    choices: quest.rewards.choices
      .map((choice) => made(state, choice))
      .filter((choice) => choice.length > 0),
  });
  const rewards = Object.fromEntries(
    Object.keys(state.characters).map((character) => [
      character,
      [...rewardsOf(state, character).filter((each) => each.quest !== id), reward()],
    ]),
  );
  const guilds = guildReward(state, quest);
  const shift: ReputationShift =
    guilds > 0
      ? { ...quest.reputation, guilds: (quest.reputation?.guilds ?? 0) + guilds }
      : (quest.reputation ?? {});
  return withReputationShift(
    {
      ...state,
      questLog: { ...state.questLog, [id]: 'done' },
      rewards: { ...state.rewards, ...rewards },
    },
    shift,
  );
}

export function withoutReward(state: GameState, character: string, quest: string): GameState {
  const left = rewardsOf(state, character).filter((each) => each.quest !== quest);
  const { [character]: _, ...others } = state.rewards;
  return { ...state, rewards: left.length > 0 ? { ...others, [character]: left } : others };
}

function save(state: GameState, quest: Quest): GameState {
  return state.profile === 'master' && questFits(state, quest)
    ? {
        ...state,
        quests: { ...state.quests, [quest.id]: { ...quest, name: quest.name.trim() } },
      }
    : state;
}

function remove(state: GameState, id: string): GameState {
  if (state.profile !== 'master' || !(id in state.quests)) {
    return state;
  }
  const { [id]: _, ...quests } = state.quests;
  const { [id]: __, ...questLog } = state.questLog;
  const { [id]: ___, ...questSteps } = state.questSteps;
  return { ...state, quests, questLog, questSteps };
}

export function reduceQuests(state: GameState, action: QuestAction): GameState {
  switch (action.type) {
    case 'acceptQuest':
      return accept(state, action.quest);
    case 'completeQuest':
      return complete(state, action.quest);
    case 'talkTo':
      return talkTo(state, action.map, action.person);
    case 'answerPrompt':
      return answerPrompt(state, action.prompt, action.accept);
    case 'expireReward':
      return state.profile === 'master' &&
        rewardsOf(state, action.character).some((each) => each.quest === action.quest)
        ? withoutReward(state, action.character, action.quest)
        : state;
    case 'saveQuest':
      return save(state, action.quest);
    case 'deleteQuest':
      return remove(state, action.id);
    case 'tickQuestStep':
      return withStepTicked(state, action.quest, action.step, action.done);
  }
}

export const GIVER_REACH = 1;

function talkTo(state: GameState, mapId: string, personId: string): GameState {
  const map = exploredMap(state);
  const person = map?.people.find((each) => each.id === personId);
  const beside =
    map?.id === mapId &&
    person !== undefined &&
    Object.keys(state.characters).some((character) =>
      exploringBeside(state, character, person.tile, GIVER_REACH),
    );
  if (!beside) {
    return state;
  }
  const key = `${mapId}/${personId}`;
  const talked = state.journey.talked ?? [];
  const remembered = talked.includes(key)
    ? state
    : { ...state, journey: { ...state.journey, talked: [...talked, key] } };
  const line = sayingOf(state, mapId, person);
  const heard =
    line && person.trade !== 'board' && remembered.playMode !== 'videogame'
      ? withPrompt(remembered, {
          id: `says:${key}`,
          kind: 'says',
          map: mapId,
          person: personId,
          line,
        })
      : remembered;
  return withMet(withPlacesFound(heard, person.reveals ?? []), {
    kind: 'talk',
    map: mapId,
    person: personId,
  });
}

function answerPrompt(state: GameState, id: string, accept: boolean): GameState {
  const prompt = promptsOf(state).find((each) => each.id === id);
  if (state.profile !== 'master' || !prompt) {
    return state;
  }
  const answered = { ...state, prompts: promptsOf(state).filter((each) => each.id !== id) };
  return accept && prompt.kind === 'step'
    ? withStepTicked(answered, prompt.quest, prompt.step, true)
    : answered;
}

export function giverWithin(state: GameState, character: string, person: string): boolean {
  const map = exploredMap(state);
  const found = map?.people.find((each) => each.id === person);
  return (
    map !== undefined &&
    found !== undefined &&
    exploringBeside(state, character, found.tile, GIVER_REACH) &&
    questsOffered(state, { map: map.id, person }).length > 0
  );
}

export type QuestMark = 'ready' | 'main' | 'new' | 'active';

export function questReady(state: GameState, quest: Quest): boolean {
  return questStatus(state, quest.id) === 'active' && allStepsDone(state, quest);
}

export function questMark(state: GameState, map: string, person: string): QuestMark | null {
  const quests = questsBy(state, { map, person });
  if (quests.some((quest) => questReady(state, quest))) {
    return 'ready';
  }
  const waiting = quests.filter(
    (quest) => questStatus(state, quest.id) === null && questUnlocked(state, quest),
  );
  if (waiting.some((quest) => quest.main)) {
    return 'main';
  }
  if (waiting.length > 0) {
    return 'new';
  }
  return quests.some((quest) => questStatus(state, quest.id) === 'active') ? 'active' : null;
}

export type PlaceMark = 'ready' | 'main' | 'side' | 'target';

export function placeQuestMark(state: GameState, maps: readonly string[]): PlaceMark | null {
  const marks = maps.flatMap((map) =>
    peopleAbout(state, state.maps[map]?.people ?? []).map((person) =>
      questMark(state, map, person.id),
    ),
  );
  if (marks.includes('ready')) {
    return 'ready';
  }
  if (marks.includes('main')) {
    return 'main';
  }
  return marks.includes('new') ? 'side' : null;
}

export function placeOfMap(
  state: GameState,
  map: string,
  seen: readonly string[] = [],
): string | null {
  const direct = Object.values(state.places).find((place) => place.maps.includes(map));
  if (direct) {
    return direct.id;
  }
  const from = Object.values(state.maps).find(
    (each) => !seen.includes(each.id) && each.exits.some((exit) => exit.to === map),
  );
  return from ? placeOfMap(state, from.id, [...seen, map]) : null;
}

function placeOfCheck(state: GameState, check: StepCheck): string | null {
  switch (check.kind) {
    case 'reach':
      return check.place;
    case 'talk':
    case 'seen':
    case 'won':
      return placeOfMap(state, check.map);
    case 'beaten': {
      const where = Object.values(state.maps).find((map) =>
        map.foes.some((foe) => foe.template === check.template),
      );
      return where ? placeOfMap(state, where.id) : null;
    }
  }
}

export function questTargets(state: GameState): Set<string> {
  const targets = new Set<string>();
  for (const quest of Object.values(state.quests)) {
    if (questStatus(state, quest.id) !== 'active' || questReady(state, quest)) {
      continue;
    }
    const next = quest.steps.find((step) => !stepDone(state, quest, step));
    const place = next?.check ? placeOfCheck(state, next.check) : null;
    if (place && state.places[place]?.discovered) {
      targets.add(place);
    }
  }
  return targets;
}
