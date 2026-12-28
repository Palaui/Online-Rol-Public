import { type BotStyle, FULL_PLAY } from '../../src/core/fight/bot.ts';
import {
  type DungeonOdds,
  type DungeonStep,
  estimateDungeon,
} from '../../src/core/fight/dungeonRun.ts';
import { mergeCost, moneyValue, type Stat, type StatBonus } from '../../src/core/gems/gems.ts';
import { forgedWeapon, mergeRule, outcomeFor } from '../../src/core/gems/merging.ts';
import { drawLoot, rollDie } from '../../src/core/loot/loot.ts';
import { familyWeapons } from '../../src/core/reputation/rankRewards.ts';
import { stockOpen } from '../../src/core/shops/shops.ts';
import type { NewPiece } from '../../src/core/state/actions.ts';
import type {
  Character,
  GameState,
  GemPiece,
  WeaponPiece,
} from '../../src/core/state/gameState.ts';
import { newPieceFor } from '../../src/core/state/pieces.ts';
import { DUNGEON_RUNS, withDungeonRooms } from './dungeonRuns.ts';
import { startedCampaign } from './startingParty.ts';
import { winRate } from './winRate.ts';

export interface Stage {
  readonly name: string;
  readonly steps: readonly DungeonStep[];
  readonly quests: readonly string[];
  readonly chests: readonly string[];
  readonly scenes: readonly string[];
}

export const JOURNEY: readonly Stage[] = [
  {
    name: 'Prat de les Cabres',
    steps: [{ map: 'map_goat_meadow' }],
    quests: ['quest_goat_meadow'],
    chests: [],
    scenes: [],
  },
  {
    name: 'Pont Vell',
    steps: [{ map: 'map_old_bridge' }],
    quests: ['quest_old_bridge'],
    chests: ['map_old_bridge'],
    scenes: ['scene_abandoned_farm', 'scene_shepherd_fold'],
  },
  {
    name: 'Font Negra',
    steps: DUNGEON_RUNS.blackSpring ?? [],
    quests: ['quest_black_spring'],
    chests: ['map_black_spring'],
    scenes: [],
  },
  {
    name: 'Cova dels Ratpenats',
    steps: DUNGEON_RUNS.batCave ?? [],
    quests: ['quest_lost_miner'],
    chests: ['map_bat_cave'],
    scenes: [],
  },
  {
    name: 'Canyar i ermita',
    steps: [{ map: 'map_reed_beds' }],
    quests: ['quest_letter', 'quest_reed_beds'],
    chests: [
      'map_reed_beds',
      'map_tavern_upstairs',
      'map_tavern_cellar',
      'map_hermitage_crypt',
      'map_mill_attic',
    ],
    scenes: [],
  },
  {
    name: 'Mina Vella',
    steps: DUNGEON_RUNS.oldMine ?? [],
    quests: ['quest_old_mine', 'quest_mine_riches', 'quest_foreman_book'],
    chests: ['map_old_mine', 'map_old_mine_lake'],
    scenes: [],
  },
  {
    name: 'Vena Blava',
    steps: DUNGEON_RUNS.blueVein ?? [],
    quests: [],
    chests: ['map_blue_vein'],
    scenes: [],
  },
  { name: 'Final de la vall', steps: [], quests: [], chests: [], scenes: [] },
];

export interface PlayStyle {
  readonly name: string;
  readonly choosesBest: boolean;
  readonly shops: boolean;
  readonly merges: boolean;
  readonly arena: boolean;
  readonly bot: BotStyle;
  readonly home: boolean;
  readonly guild: boolean;
  readonly advised?: boolean;
}

export const PLAY_STYLES: readonly PlayStyle[] = [
  {
    name: 'fluixos',
    choosesBest: false,
    shops: false,
    merges: false,
    arena: false,
    bot: { plainOnly: true, careless: true },
    home: false,
    guild: false,
  },
  {
    name: 'fluixos aconsellats',
    choosesBest: false,
    shops: false,
    merges: false,
    arena: false,
    bot: { plainOnly: true, careless: true },
    home: false,
    guild: false,
    advised: true,
  },
  {
    name: 'decents',
    choosesBest: true,
    shops: true,
    merges: true,
    arena: true,
    bot: FULL_PLAY,
    home: false,
    guild: false,
  },
  {
    name: 'experts',
    choosesBest: true,
    shops: true,
    merges: true,
    arena: true,
    bot: FULL_PLAY,
    home: true,
    guild: true,
  },
];

const DECENT = PLAY_STYLES[2] as PlayStyle;
const LIKELY_WIPE = 0.5;
const RICH_COINS = 40;

type Lesson = 'equip' | 'merge' | 'shop' | 'skills';
const SUPPER = 3;
const RESTED: Stat = 'damage';
const HONED: Stat = 'armourClass';
const HONING_FROM = 3;
const FAMILY_FROM = 3;
const CARELESS_SWAP = 0.5;

const SHOPS = ['map_riudarenes_market', 'map_hunter_hut'];
const ARENA = 'map_riudarenes_arena';
const ARENA_WIN = 0.5;

const STAT_WEIGHTS: Readonly<Record<string, number>> = {
  health: 1,
  armourClass: 2,
  damage: 2,
  armourClassReduction: 2,
  damageReduction: 3,
  movement: 1,
  initiative: 0.5,
  perception: 0.5,
};

export interface Bag {
  readonly gems: string[];
  readonly weapons: WeaponPiece[];
  money: number;
  readonly devices: Set<number>;
  readonly arena: Set<string>;
  readonly stock: Map<string, number>;
}

export interface StageReport {
  readonly stage: string;
  readonly odds: DungeonOdds;
  readonly passives: readonly number[];
  readonly weaponRarities: readonly number[];
  readonly money: number;
  readonly arena: number;
  readonly lessons: number;
  readonly state: GameState;
}

function bonusScore(bonus: StatBonus): number {
  return Object.entries(bonus).reduce(
    (sum, [stat, value]) => sum + (STAT_WEIGHTS[stat] ?? 0) * (value ?? 0),
    0,
  );
}

function gemScore(state: GameState, id: string | undefined): number {
  const gem = id === undefined ? undefined : state.gems[id];
  return gem ? bonusScore(gem.bonus) + gem.rarity / 10 : -1;
}

function weaponScore(state: GameState, id: string | undefined): number {
  const weapon = id === undefined ? undefined : state.weapons[id];
  return weapon ? weapon.rarity * 10 + weapon.gemSlots : -1;
}

function weaponRoots(state: GameState): Map<string, string> {
  const parent = new Map<string, string>();
  for (const weapon of Object.values(state.weapons)) {
    for (const row of weapon.evolutions) {
      if (!parent.has(row.weapon)) {
        parent.set(row.weapon, weapon.id);
      }
    }
  }
  const roots = new Map<string, string>();
  for (const id of Object.keys(state.weapons)) {
    let at = id;
    while (parent.has(at)) {
      at = parent.get(at) ?? at;
    }
    roots.set(id, at);
  }
  return roots;
}

function withCharacters(state: GameState, change: (character: Character) => Character): GameState {
  return {
    ...state,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => [id, change(character)]),
    ),
  };
}

function collect(state: GameState, bag: Bag, pieces: readonly NewPiece[]): void {
  for (const piece of pieces) {
    if (piece.kind === 'device') {
      bag.devices.add(piece.copies);
    } else if (piece.kind === 'weapon') {
      const made = newPieceFor(state, piece);
      if (made?.kind === 'weapon') {
        bag.weapons.push(made);
      }
    } else {
      const gem = state.gems[piece.gem];
      if (gem?.type === 'money') {
        bag.money += moneyValue(gem);
      } else if (gem) {
        bag.gems.push(gem.id);
      }
    }
  }
}

function isPiece(value: unknown): value is NewPiece {
  const kind = (value as { kind?: unknown } | null)?.kind;
  return kind === 'gem' || kind === 'weapon' || kind === 'device';
}

function gain(state: GameState, piece: NewPiece): number {
  if (piece.kind === 'gem') {
    return gemScore(state, piece.gem);
  }
  if (piece.kind === 'weapon') {
    const roots = weaponRoots(state);
    const root = roots.get(piece.weapon);
    const held = Object.values(state.characters)
      .flatMap((character) => character.weapons)
      .filter((each) => each && roots.get(each.weapon) === root)
      .map((each) => weaponScore(state, each?.weapon));
    return held.length > 0 ? weaponScore(state, piece.weapon) - Math.min(...held) : 0;
  }
  return 1;
}

function questPieces(state: GameState, quest: string): NewPiece[] {
  const rewards = state.quests[quest]?.rewards;
  if (!rewards) {
    return [];
  }
  const chosen = rewards.choices.map(
    (options) =>
      [...options].filter(isPiece).sort((a, b) => gain(state, b) - gain(state, a))[0] ?? null,
  );
  return [...rewards.simple.filter(isPiece), ...chosen.filter((piece) => piece !== null)];
}

function chestPieces(state: GameState, map: string): NewPiece[] {
  return (state.maps[map]?.secrets ?? [])
    .filter((secret) => secret.kind === 'chest')
    .flatMap((secret) => secret.contents.filter(isPiece));
}

function scenePieces(state: GameState, scene: string): NewPiece[] {
  const steps = state.scenes[scene]?.steps ?? [];
  const given = steps.flatMap((step) =>
    (step.effects ?? []).flatMap((effect) => (effect.kind === 'give' ? [effect.pieces] : [])),
  );
  return (given[0] ?? []).filter(isPiece);
}

function lootPieces(state: GameState, steps: readonly DungeonStep[], random: () => number) {
  return steps.flatMap((step) =>
    (state.maps[step.map]?.foes ?? []).flatMap((foe) => {
      const monster = state.monsters[foe.template];
      return monster ? drawLoot(state, monster.loot, rollDie(random), random) : [];
    }),
  );
}

function equippedPassives(state: GameState): { character: string; slot: number; gem?: string }[] {
  return Object.values(state.characters).flatMap((character) =>
    character.passives.map((piece, slot) => ({
      character: character.id,
      slot,
      ...(piece ? { gem: piece.gem } : {}),
    })),
  );
}

function withPassive(state: GameState, character: string, slot: number, gem: string | null) {
  return withCharacters(state, (each) =>
    each.id === character
      ? {
          ...each,
          passives: each.passives.map((piece, index): GemPiece | null =>
            index === slot ? (gem ? { kind: 'gem', gem } : null) : piece,
          ),
        }
      : each,
  );
}

function withWeapon(state: GameState, character: string, slot: number, piece: WeaponPiece) {
  return withCharacters(state, (each) =>
    each.id === character
      ? { ...each, weapons: each.weapons.map((held, index) => (index === slot ? piece : held)) }
      : each,
  );
}

function takeOut(list: string[], id: string): void {
  list.splice(list.indexOf(id), 1);
}

function heldWeapons(state: GameState) {
  return Object.values(state.characters).flatMap((character) =>
    character.weapons.flatMap((piece, slot) =>
      piece ? [{ character: character.id, slot, piece }] : [],
    ),
  );
}

function rearmed(piece: WeaponPiece, old: WeaponPiece): WeaponPiece {
  const moving = old.gems.filter(
    (gem): gem is GemPiece => gem !== null && !piece.gems.some((each) => each?.gem === gem.gem),
  );
  return {
    ...piece,
    gems: piece.gems.map((slot) => slot ?? moving.shift() ?? null),
  };
}

function equip(start: GameState, bag: Bag): GameState {
  let state = start;
  for (;;) {
    const best = bag.gems
      .filter((id) => state.gems[id]?.type === 'playerPassive')
      .sort((a, b) => gemScore(state, b) - gemScore(state, a))[0];
    const worst = equippedPassives(state).sort(
      (a, b) => gemScore(state, a.gem) - gemScore(state, b.gem),
    )[0];
    if (!best || !worst || gemScore(state, best) <= gemScore(state, worst.gem)) {
      break;
    }
    takeOut(bag.gems, best);
    if (worst.gem) {
      bag.gems.push(worst.gem);
    }
    state = withPassive(state, worst.character, worst.slot, best);
  }
  const roots = weaponRoots(state);
  for (const piece of [...bag.weapons].sort(
    (a, b) => weaponScore(state, b.weapon) - weaponScore(state, a.weapon),
  )) {
    const held = heldWeapons(state)
      .filter((each) => roots.get(each.piece.weapon) === roots.get(piece.weapon))
      .sort((a, b) => weaponScore(state, a.piece.weapon) - weaponScore(state, b.piece.weapon))[0];
    if (held && weaponScore(state, piece.weapon) > weaponScore(state, held.piece.weapon)) {
      bag.weapons.splice(bag.weapons.indexOf(piece), 1);
      bag.weapons.push({ ...held.piece, gems: held.piece.gems.map(() => null) });
      state = withWeapon(state, held.character, held.slot, rearmed(piece, held.piece));
    }
  }
  for (const held of heldWeapons(state)) {
    const gems = held.piece.gems.map((slot) => {
      if (slot) {
        return slot;
      }
      const best = bag.gems
        .filter((id) => {
          const type = state.gems[id]?.type;
          return type === 'weaponPassive' || type === 'skill';
        })
        .sort((a, b) => gemScore(state, b) - gemScore(state, a))[0];
      if (!best) {
        return null;
      }
      takeOut(bag.gems, best);
      return { kind: 'gem' as const, gem: best };
    });
    state = withWeapon(state, held.character, held.slot, { ...held.piece, gems });
  }
  return state;
}

function equippedCount(state: GameState, id: string): number {
  return Object.values(state.characters).reduce(
    (sum, character) => sum + character.passives.filter((piece) => piece?.gem === id).length,
    0,
  );
}

function unequipOne(state: GameState, id: string): GameState {
  for (const character of Object.values(state.characters)) {
    const slot = character.passives.findIndex((piece) => piece?.gem === id);
    if (slot >= 0) {
      return withPassive(state, character.id, slot, null);
    }
  }
  return state;
}

function mergeGems(
  start: GameState,
  bag: Bag,
  random: () => number,
): { state: GameState; changed: boolean } {
  let state = start;
  let changed = false;
  for (const id of new Set(bag.gems)) {
    const gem = state.gems[id];
    const cost = gem ? mergeCost(gem.rarity) : null;
    const rule = gem && mergeRule(state, { kind: 'gem', piece: gem });
    if (!cost || !rule || !bag.devices.has(cost)) {
      continue;
    }
    const loose = bag.gems.filter((each) => each === id).length;
    const worn = equippedCount(state, id);
    if (loose < cost - 1 || loose + Math.min(worn, 1) < cost) {
      continue;
    }
    for (let taken = 0; taken < Math.min(loose, cost); taken += 1) {
      takeOut(bag.gems, id);
    }
    if (loose < cost) {
      state = unequipOne(state, id);
    }
    const into = outcomeFor(rule, rollDie(random));
    if (into) {
      bag.gems.push(into.piece.id);
    }
    changed = true;
  }
  return { state, changed };
}

function mergeWeapons(
  start: GameState,
  bag: Bag,
  random: () => number,
): { state: GameState; changed: boolean } {
  let state = start;
  let changed = false;
  for (const id of new Set(bag.weapons.map((piece) => piece.weapon))) {
    const weapon = state.weapons[id];
    const cost = weapon ? mergeCost(weapon.rarity) : null;
    const rule = weapon && mergeRule(state, { kind: 'weapon', piece: weapon });
    if (!cost || !rule || !bag.devices.has(cost)) {
      continue;
    }
    const loose = bag.weapons.filter((piece) => piece.weapon === id);
    const worn = heldWeapons(state).find((each) => each.piece.weapon === id);
    if (loose.length < cost - 1 || loose.length + (worn ? 1 : 0) < cost) {
      continue;
    }
    for (const piece of loose.slice(0, cost)) {
      bag.weapons.splice(bag.weapons.indexOf(piece), 1);
      bag.gems.push(...piece.gems.flatMap((gem) => (gem ? [gem.gem] : [])));
    }
    const into = outcomeFor(rule, rollDie(random));
    if (into?.kind === 'weapon') {
      const made = forgedWeapon(into.piece);
      if (loose.length < cost && worn) {
        state = withWeapon(state, worn.character, worn.slot, rearmed(made, worn.piece));
      } else {
        bag.weapons.push(made);
      }
    }
    changed = true;
  }
  return { state, changed };
}

function mergeAll(start: GameState, bag: Bag, random: () => number): GameState {
  let state = start;
  for (let changed = true; changed; ) {
    const gems = mergeGems(state, bag, random);
    const weapons = mergeWeapons(gems.state, bag, random);
    changed = gems.changed || weapons.changed;
    state = equip(weapons.state, bag);
  }
  return state;
}

function shop(start: GameState, bag: Bag): GameState {
  let state = start;
  const stock = SHOPS.flatMap((map) =>
    (state.maps[map]?.vendors ?? []).flatMap((vendor) =>
      vendor.stock.map((entry, index) => ({ key: `${map}/${vendor.id}/${index}`, entry })),
    ),
  );
  for (;;) {
    const offers = stock
      .filter(
        ({ key, entry }) =>
          stockOpen(state, entry) &&
          (bag.stock.get(key) ?? entry.left) > 0 &&
          entry.price <= bag.money,
      )
      .flatMap(({ key, entry }) => {
        const piece = entry.piece;
        if (piece.kind === 'device') {
          return bag.devices.has(piece.copies) ? [] : [{ key, entry, worth: 100 }];
        }
        if (piece.kind === 'gem' && state.gems[piece.gem]?.type === 'playerPassive') {
          const worst = Math.min(
            ...equippedPassives(state).map((each) => gemScore(state, each.gem)),
          );
          const worth = gemScore(state, piece.gem) - worst;
          return worth > 0 ? [{ key, entry, worth: worth / entry.price }] : [];
        }
        if (piece.kind === 'weapon') {
          const worth = gain(state, { kind: 'weapon', weapon: piece.weapon });
          return worth > 0 ? [{ key, entry, worth: worth / entry.price }] : [];
        }
        return [];
      })
      .sort((a, b) => b.worth - a.worth);
    const best = offers[0];
    if (!best) {
      return state;
    }
    bag.money -= best.entry.price;
    bag.stock.set(best.key, (bag.stock.get(best.key) ?? best.entry.left) - 1);
    if (isPiece(best.entry.piece)) {
      collect(state, bag, [best.entry.piece]);
    }
    state = equip(state, bag);
  }
}

function arenaRate(state: GameState, level: number, random: () => number, runs: number): number {
  const keeper = state.maps[ARENA]?.people.find((person) => person.challenges);
  const challenge = keeper?.challenges?.[level - 1];
  return challenge ? winRate(state, { map: ARENA, monsters: challenge.monsters }, runs, random) : 0;
}

function climbArena(state: GameState, bag: Bag, random: () => number, runs: number): number {
  const keeper = state.maps[ARENA]?.people.find((person) => person.challenges);
  const challenges = keeper?.challenges ?? [];
  let reached = 0;
  for (const [index, challenge] of challenges.entries()) {
    if (!bag.arena.has(challenge.id) && arenaRate(state, index + 1, random, runs) < ARENA_WIN) {
      break;
    }
    if (!bag.arena.has(challenge.id)) {
      bag.arena.add(challenge.id);
      collect(state, bag, challenge.rewards);
    }
    reached = index + 1;
  }
  return reached;
}

function rarityCounts(rarities: readonly number[]): number[] {
  const counts = [0, 0, 0, 0, 0];
  for (const rarity of rarities) {
    counts[rarity] = (counts[rarity] ?? 0) + 1;
  }
  return counts;
}

function takeAsFound(start: GameState, bag: Bag, random: () => number): GameState {
  let state = start;
  for (const id of [...bag.gems]) {
    const gem = state.gems[id];
    if (gem?.type !== 'playerPassive') {
      continue;
    }
    const slots = equippedPassives(state);
    const empty = slots.find((each) => each.gem === undefined);
    const swapped =
      random() < CARELESS_SWAP ? slots[Math.floor(random() * slots.length)] : undefined;
    const slot = empty ?? swapped;
    if (!slot) {
      continue;
    }
    takeOut(bag.gems, id);
    if (slot.gem) {
      bag.gems.push(slot.gem);
    }
    state = withPassive(state, slot.character, slot.slot, id);
  }
  return state;
}

function withHome(state: GameState, stage: number): GameState {
  return withCharacters(state, (character) => {
    const first = character.passives.findIndex((piece) => piece !== null);
    const passives =
      stage >= HONING_FROM && first >= 0
        ? character.passives.map((piece, slot) =>
            piece && slot === first && piece.honed === undefined
              ? { ...piece, honed: HONED }
              : piece,
          )
        : character.passives;
    return { ...character, fed: SUPPER, rested: RESTED, passives };
  });
}

function withFamilyWeapons(state: GameState): GameState {
  const family = familyWeapons(state).filter(
    (piece): piece is WeaponPiece => piece.kind === 'weapon',
  );
  return withCharacters(state, (character) => {
    const held = character.weapons[0];
    const icon = held ? state.weapons[held.weapon]?.icon : undefined;
    const chosen = family.find((piece) => state.weapons[piece.weapon]?.icon === icon);
    return held && chosen
      ? {
          ...character,
          weapons: character.weapons.map((each, slot) => (slot === 0 ? chosen : each)),
        }
      : character;
  });
}

function nextLesson(bag: Bag, learned: ReadonlySet<Lesson>): Lesson | null {
  const due: Lesson[] = [
    'equip',
    ...(bag.devices.size > 0 ? (['merge'] as const) : []),
    ...(bag.money >= RICH_COINS ? (['shop'] as const) : []),
    'skills',
  ];
  return due.find((lesson) => !learned.has(lesson)) ?? null;
}

function withLessons(style: PlayStyle, learned: ReadonlySet<Lesson>): PlayStyle {
  return {
    ...style,
    choosesBest: style.choosesBest || learned.has('equip'),
    merges: style.merges || learned.has('merge'),
    shops: style.shops || learned.has('shop'),
    bot: learned.has('skills') ? FULL_PLAY : style.bot,
  };
}

function prepared(state: GameState, bag: Bag, random: () => number, style: PlayStyle): GameState {
  if (!style.choosesBest) {
    return takeAsFound(state, bag, random);
  }
  const shopped = style.shops ? shop(state, bag) : equip(state, bag);
  return style.merges ? mergeAll(shopped, bag, random) : equip(shopped, bag);
}

export function playJourney(
  random: () => number,
  runs: number,
  onStage: (report: StageReport) => void,
  style: PlayStyle = DECENT,
): void {
  let state = withDungeonRooms(startedCampaign());
  const bag: Bag = {
    gems: [],
    weapons: [],
    money: 0,
    devices: new Set(),
    arena: new Set(),
    stock: new Map(),
  };
  const characters = Object.keys(state.characters);
  const learned = new Set<Lesson>();
  for (const [index, stage] of JOURNEY.entries()) {
    let playing = withLessons(style, learned);
    state = prepared(state, bag, random, playing);
    if (style.guild && index === FAMILY_FROM) {
      state = withFamilyWeapons(state);
    }
    const ready = style.home ? withHome(state, index) : state;
    let odds = estimateDungeon(ready, characters, stage.steps, random, runs, playing.bot);
    let lesson = style.advised && stage.steps.length > 0 ? nextLesson(bag, learned) : null;
    while (lesson && odds.clearRate < LIKELY_WIPE) {
      learned.add(lesson);
      playing = withLessons(style, learned);
      state = prepared(state, bag, random, playing);
      odds = estimateDungeon(state, characters, stage.steps, random, runs, playing.bot);
      lesson = nextLesson(bag, learned);
    }
    const arena = style.arena ? climbArena(state, bag, random, runs) : 0;
    onStage({
      stage: stage.name,
      odds,
      passives: rarityCounts(
        equippedPassives(state).map((each) => state.gems[each.gem ?? '']?.rarity ?? 0),
      ),
      weaponRarities: rarityCounts(
        heldWeapons(state).map((each) => state.weapons[each.piece.weapon]?.rarity ?? 0),
      ),
      money: bag.money,
      arena,
      lessons: learned.size,
      state,
    });
    collect(state, bag, lootPieces(state, stage.steps, random));
    collect(
      state,
      bag,
      stage.chests.flatMap((map) => chestPieces(state, map)),
    );
    collect(
      state,
      bag,
      stage.scenes.flatMap((scene) => scenePieces(state, scene)),
    );
    collect(
      state,
      bag,
      stage.quests.flatMap((quest) => questPieces(state, quest)),
    );
    state = {
      ...state,
      questLog: {
        ...state.questLog,
        ...Object.fromEntries(stage.quests.map((quest) => [quest, 'done' as const])),
      },
    };
    state = prepared(state, bag, random, withLessons(style, learned));
  }
}
