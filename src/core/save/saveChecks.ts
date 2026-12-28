import { LOOK_KINDS, type LookKind } from '../character/look.ts';
import { JOINABLE, type Joinable, VEIN_MOODS, type VeinMood } from '../decisions/decisions.ts';
import { isBedroom } from '../home/bedroomRoles.ts';
import { LOG_KINDS, type LogKind } from '../log/gameLog.ts';
import { isMountIcon, isMountStrength } from '../mounts/mounts.ts';
import { isPrompt } from '../quests/prompts.ts';
import { STEP_CHECK_KINDS } from '../quests/steps.ts';
import { isSceneFace } from '../scenes/sceneFaces.ts';
import type { GameState } from '../state/gameState.ts';
import { PLAY_MODES, type PlayMode } from '../state/playMode.ts';
import { ADVICE_KINDS, type AdviceKind } from '../tutorial/advice.ts';
import { isPathGround } from '../world/pathGround.ts';
import { DAY_PARTS, type DayPart } from '../world/sun.ts';

import {
  type Check,
  hasFields,
  isNumber,
  isRecord,
  isText,
  listOf,
  orEmpty,
  recordOf,
} from './saveCheckers.ts';
import { isBattleMap, isFight, isPlace, isWorld, isWorldPath } from './saveMapChecks.ts';
import {
  isCharacter,
  isFamily,
  isGem,
  isMonster,
  isPiece,
  isReputation,
  isRewardPiece,
  isRoll,
  isWeapon,
} from './savePieceChecks.ts';

const isStepCheck: Check = (check) =>
  check === undefined ||
  hasFields(check, {
    kind: (kind) => STEP_CHECK_KINDS.includes(kind as (typeof STEP_CHECK_KINDS)[number]),
  });

const isDecision: Check = (value) =>
  hasFields(value, {
    id: isText,
    question: isText,
    status: (status) => status === 'draft' || status === 'open' || status === 'closed',
    votes: recordOf(isText),
    chosen: (chosen) => chosen === undefined || isText(chosen),
    opens: (opens) =>
      opens === undefined ||
      hasFields(opens, {
        kind: (kind) => STEP_CHECK_KINDS.includes(kind as (typeof STEP_CHECK_KINDS)[number]),
      }),
    options: listOf((option) =>
      hasFields(option, {
        id: isText,
        text: isText,
        reputation: (reputation) => reputation === undefined || isReputation(reputation),
        effects: (effects) => effects === undefined || isRecord(effects),
      }),
    ),
  });

const isQuest: Check = (value) =>
  hasFields(value, {
    id: isText,
    name: isText,
    description: isText,
    giver: orEmpty((giver) => hasFields(giver, { map: isText, person: isText })),
    reveals: listOf(isText),
    steps: listOf((step) =>
      hasFields(step, {
        id: isText,
        text: isText,
        check: isStepCheck,
        or: isStepCheck,
      }),
    ),
    rewards: (rewards) =>
      hasFields(rewards, {
        simple: listOf(isRewardPiece),
        choices: listOf(listOf(isRewardPiece)),
      }),
    reputation: (reputation) => reputation === undefined || isReputation(reputation),
    main: (main) => main === undefined || hasFields(main, { chapter: isNumber, order: isNumber }),
    guild: (guild) => guild === undefined || isNumber(guild),
    thanks: (thanks) => thanks === undefined || isText(thanks),
    requires: (requires) => requires === undefined || listOf(isText)(requires),
  });

const isPendingReward: Check = (value) =>
  hasFields(value, {
    quest: isText,
    simple: listOf(isPiece),
    choices: listOf(listOf(isPiece)),
  });

const isCreation: Check = (value) =>
  hasFields(value, {
    gems: listOf(isText),
    weapons: listOf((weapon) => hasFields(weapon, { weapon: isText, gems: listOf(isText) })),
  });

export const isGameState = (value: unknown): value is GameState =>
  hasFields(value, {
    gems: recordOf(isGem),
    gemFamilies: recordOf(isFamily),
    monsterFamilies: recordOf(isFamily),
    weapons: recordOf(isWeapon),
    characters: recordOf(isCharacter),
    monsters: recordOf(isMonster),
    viewingMonster: orEmpty(isText),
    rolls: listOf(isRoll),
    maps: recordOf(isBattleMap),
    viewingMap: orEmpty(isText),
    world: isWorld,
    viewingWorld: (value) => typeof value === 'boolean',
    places: recordOf(isPlace),
    paths: recordOf(isWorldPath),
    journey: (journey) =>
      hasFields(journey, {
        place: orEmpty(isText),
        time: isNumber,
        shortRests: listOf(isText),
        talked: (talked) => talked === undefined || listOf(isText)(talked),
        lastSafe: (place) => place === undefined || isText(place),
        heading: (heading) =>
          heading === undefined ||
          hasFields(heading, {
            to: isText,
            votes: recordOf((vote) => vote === 'stop' || vote === 'go'),
          }),
        proposal: (proposal) =>
          proposal === undefined ||
          hasFields(proposal, {
            to: isText,
            by: isText,
            votes: recordOf((vote) => vote === 'stop' || vote === 'go'),
          }),
        waylaid: (waylaid) =>
          waylaid === undefined ||
          hasFields(waylaid, { path: orEmpty(isText), offered: orEmpty(isText) }),
        quiet: (quiet) => quiet === undefined || quiet === true,
        veinShut: (shut) => shut === undefined || shut === true,
      }),
    revealed: (revealed) =>
      hasFields(revealed, { gem: listOf(isText), weapon: listOf(isText), monster: listOf(isText) }),
    fight: orEmpty(isFight),
    spoils: listOf(isPiece),
    log: listOf((entry) =>
      hasFields(entry, {
        time: isNumber,
        kind: (kind) => LOG_KINDS.includes(kind as LogKind),
        params: isRecord,
      }),
    ),
    spentUses: recordOf(recordOf(isNumber)),
    progress: (progress) =>
      hasFields(progress, {
        wonMaps: listOf(isText),
        completedPlaces: listOf(isText),
        beaten: listOf(isText),
        roadMet: (met) => met === undefined || recordOf(isNumber)(met),
        rumourNight: (night) => night === undefined || isNumber(night),
        chapters: (chapters) => chapters === undefined || listOf(isNumber)(chapters),
        veinMood: (mood) => mood === undefined || VEIN_MOODS.includes(mood as VeinMood),
        joined: (group) => group === undefined || JOINABLE.includes(group as Joinable),
      }),
    hand: orEmpty(isPiece),
    profile: (profile) => profile === 'master' || profile === 'player',
    playMode: (mode) => PLAY_MODES.includes(mode as PlayMode),
    selected: isText,
    creation: orEmpty(isCreation),
    quests: recordOf(isQuest),
    questLog: recordOf((status) => status === 'active' || status === 'done'),
    rewards: recordOf(listOf(isPendingReward)),
    devices: listOf(isNumber),
    questSteps: recordOf(listOf(isText)),
    reputation: isReputation,
    decisions: recordOf(isDecision),
    rollRequests: listOf((request) =>
      hasFields(request, {
        id: isText,
        characters: listOf(isText),
        answered: listOf(isText),
        secret: (secret) => typeof secret === 'boolean',
      }),
    ),
    cart: orEmpty(listOf(orEmpty(isPiece))),
    foodBag: listOf(orEmpty(isPiece)),
    mounts: recordOf((mount) =>
      hasFields(mount, {
        id: isText,
        name: isText,
        description: isText,
        icon: isMountIcon,
        level: isNumber,
        speed: isNumber,
        bank: isNumber,
        grounds: listOf(isPathGround),
        strength: isMountStrength,
        price: isNumber,
      }),
    ),
    stable: (stable) =>
      hasFields(stable, {
        owned: recordOf((owned) =>
          hasFields(owned, {
            tier: isNumber,
            bags: (bags) => bags === undefined || listOf(orEmpty(isPiece))(bags),
          }),
        ),
        riding: orEmpty(isText),
      }),
    chest: listOf(orEmpty(isPiece)),
    home: (home) =>
      hasFields(home, {
        levels: recordOf(isNumber),
        earned: listOf(isText),
        works: (works) =>
          works === undefined ||
          recordOf((work) =>
            hasFields(work, { recipe: isText, by: isText, ready: isNumber, piece: isPiece }),
          )(works),
        picked: (picked) => picked === undefined || recordOf(isNumber)(picked),
        crafted: (crafted) => crafted === undefined || listOf(isText)(crafted),
        bedrooms: (bedrooms) => bedrooms === undefined || recordOf(isBedroom)(bedrooms),
      }),
    voices: recordOf((voice) =>
      hasFields(voice, {
        shown: (shown) => typeof shown === 'boolean',
        line: (line) => line === undefined || isText(line),
      }),
    ),
    notes: listOf((note) =>
      hasFields(note, { id: isText, to: listOf(isText), text: isText, at: isNumber }),
    ),
    scenes: recordOf((scene) =>
      hasFields(scene, {
        id: isText,
        place: isText,
        start: isText,
        steps: listOf((step) =>
          hasFields(step, {
            id: isText,
            text: isText,
            decision: (decision) => decision === undefined || isDecision(decision),
            branches: (branches) =>
              branches === undefined ||
              listOf((branch) =>
                hasFields(branch, {
                  decision: isText,
                  option: isText,
                  next: (next) => next === null || isText(next),
                }),
              )(branches),
          }),
        ),
        repeatable: (repeatable) => typeof repeatable === 'boolean',
        after: (after) => after === undefined || isText(after),
        when: (when) => when === undefined || DAY_PARTS.includes(when as DayPart),
        vendors: listOf((vendor) => hasFields(vendor, { id: isText, name: isText })),
        faces: (faces) => faces === undefined || recordOf(isSceneFace)(faces),
      }),
    ),
    sceneRun: orEmpty((run) =>
      hasFields(run, {
        scene: isText,
        step: isText,
        pressed: listOf(isText),
        votes: recordOf(isText),
        rolls: recordOf(isNumber),
      }),
    ),
    scenesDone: listOf(isText),
    prompts: (prompts) => prompts === undefined || listOf(isPrompt)(prompts),
    marching: (marching) => marching === undefined || listOf(isText)(marching),
    coinAccount: (account) =>
      account === undefined || (Number.isInteger(account) && (account as number) >= 0),
    mountNews: (news) =>
      news === undefined ||
      news === null ||
      hasFields(news, { mount: isText, from: orEmpty(isNumber), to: isNumber }),
    meal: (meal) =>
      meal === undefined ||
      hasFields(meal, {
        since: isNumber,
        hours: isNumber,
        gem: (gem) => gem === undefined || isText(gem),
      }),
    advice: (advice) =>
      advice === undefined ||
      hasFields(advice, {
        kind: (kind) => ADVICE_KINDS.includes(kind as AdviceKind),
        seen: listOf(isText),
        map: (map) => map === undefined || isText(map),
        wipes: (wipes) => wipes === undefined || isNumber(wipes),
      }),
    tutorial: (tutorial) =>
      tutorial === undefined ||
      hasFields(tutorial, {
        on: (on) => typeof on === 'boolean',
        seen: recordOf(listOf(isText)),
      }),
    looks: recordOf((look) =>
      hasFields(look, {
        id: isText,
        name: isText,
        kind: (kind) => LOOK_KINDS.includes(kind as LookKind),
        style: isText,
        craft: (craft) => craft === undefined || isNumber(craft),
        reward: orEmpty((reward) =>
          hasFields(reward, {
            kind: (kind) => kind === 'monster' || kind === 'place' || kind === 'arena',
            id: isText,
          }),
        ),
      }),
    ),
  }) &&
  isRecord(value) &&
  isRecord(value.characters) &&
  typeof value.selected === 'string' &&
  value.selected in value.characters &&
  isRecord(value.monsters) &&
  (value.viewingMonster === null || String(value.viewingMonster) in value.monsters) &&
  isRecord(value.maps) &&
  (value.viewingMap === null || String(value.viewingMap) in value.maps);
