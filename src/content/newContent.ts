import type { BattleMap } from '../core/map/battleMap.ts';
import type { GameState } from '../core/state/gameState.ts';
import { OLD_MINE_NOTES, OLD_PEOPLE_NOTES } from './groupNotes.ts';
import { ORDER_LAKE_ID } from './orderLake.ts';
import { sampleCampaign } from './sampleCampaign.ts';
import { withWeavers } from './weaversRename.ts';

function withLookStock(map: BattleMap, sample: BattleMap | undefined): BattleMap {
  if (!sample) {
    return map;
  }
  const vendors = map.vendors.map((vendor) => {
    const fresh = sample.vendors.find((each) => each.id === vendor.id);
    const looks = (fresh?.stock ?? []).filter((item) => item.piece.kind === 'look');
    return looks.length > 0 ? { ...vendor, stock: [...vendor.stock, ...looks] } : vendor;
  });
  const added = sample.vendors.filter(
    (vendor) =>
      !map.vendors.some((each) => each.id === vendor.id) &&
      vendor.stock.every((item) => item.piece.kind === 'look'),
  );
  return { ...map, vendors: [...vendors, ...added] };
}

export function withNewContent(state: GameState): GameState {
  const sample = sampleCampaign();
  const monsters = Object.fromEntries(
    Object.entries(state.monsters).map(([id, monster]) => {
      const look = sample.monsters[id]?.look;
      return [id, monster.look || !look ? monster : { ...monster, look }];
    }),
  );
  if (Object.keys(state.looks).length > 0) {
    return withDecisions(withQuests(withCoinNames({ ...state, monsters }, sample), sample), sample);
  }
  const maps = Object.fromEntries(
    Object.entries(state.maps).map(([id, map]) => [id, withLookStock(map, sample.maps[id])]),
  );
  return withDecisions(
    withQuests(withCoinNames({ ...state, monsters, looks: sample.looks, maps }, sample), sample),
    sample,
  );
}

function withDecisions(state: GameState, sample: GameState): GameState {
  const decided =
    Object.keys(state.decisions).length > 0 ? state : { ...state, decisions: sample.decisions };
  return withEndings(withWeavers(withDecisionMoments(decided, sample), sample), sample);
}

function withDecisionMoments(state: GameState, sample: GameState): GameState {
  let changed = false;
  const decisions = { ...state.decisions };
  for (const fresh of Object.values(sample.decisions)) {
    const kept = decisions[fresh.id];
    if (!kept) {
      decisions[fresh.id] = fresh;
      changed = true;
      continue;
    }
    const moods = kept.options.map((option) => {
      const mood = fresh.options.find((each) => each.id === option.id)?.effects?.veinMood;
      return mood && option.effects?.veinMood === undefined
        ? { ...option, effects: { ...option.effects, veinMood: mood } }
        : option;
    });
    if (kept.status === 'draft' && moods.some((option, index) => option !== kept.options[index])) {
      decisions[fresh.id] = { ...kept, options: moods };
      changed = true;
    }
    if (kept.status !== 'draft' || kept.opens || !fresh.opens) {
      continue;
    }
    decisions[fresh.id] = {
      ...kept,
      opens: fresh.opens,
      options: kept.options.map((option) => {
        const effects = fresh.options.find((each) => each.id === option.id)?.effects;
        return effects && !option.effects ? { ...option, effects } : option;
      }),
    };
    changed = true;
  }
  return changed ? { ...state, decisions } : state;
}

function withGivers(map: BattleMap, sample: BattleMap | undefined): BattleMap {
  const missing = (sample?.people ?? []).filter(
    (person) => !map.people.some((each) => each.id === person.id),
  );
  return missing.length > 0 ? { ...map, people: [...map.people, ...missing] } : map;
}

function withQuests(state: GameState, sample: GameState): GameState {
  if (Object.keys(state.quests).length > 0) {
    return withGroupQuests(withSampleSteps(state, sample), sample);
  }
  const quests = Object.values(sample.quests).filter(
    (quest) => quest.giver === null || quest.giver.map in state.maps,
  );
  const giverMaps = new Set(quests.flatMap((quest) => (quest.giver ? [quest.giver.map] : [])));
  const maps = Object.fromEntries(
    Object.entries(state.maps).map(([id, map]) => [
      id,
      giverMaps.has(id) ? withGivers(map, sample.maps[id]) : map,
    ]),
  );
  return { ...state, maps, quests: Object.fromEntries(quests.map((quest) => [quest.id, quest])) };
}

function withSampleSteps(state: GameState, sample: GameState): GameState {
  const missing = Object.values(state.quests).filter(
    (quest) => quest.steps.length === 0 && (sample.quests[quest.id]?.steps.length ?? 0) > 0,
  );
  if (missing.length === 0) {
    return state;
  }
  return {
    ...state,
    quests: {
      ...state.quests,
      ...Object.fromEntries(
        missing.map((quest) => [
          quest.id,
          { ...quest, steps: sample.quests[quest.id]?.steps ?? [] },
        ]),
      ),
    },
  };
}

const OLD_COIN_NAMES: Readonly<Record<string, string>> = {
  gem_money_shard: 'Esquerda de moneda',
  gem_money_copper: 'Moneda de coure',
  gem_money_silver: 'Moneda d’argent',
  gem_money_gold: 'Moneda d’or',
  gem_money_crown: 'Corona de moneda',
  gem_money_chest: 'Cofre de monedes',
  gem_money_treasure: 'Tresor reial',
};

const OLD_COIN_WORDS: readonly (readonly [string, string])[] = [
  ['una moneda d’or', 'una moneda lila'],
  ['una moneda de coure', 'una moneda verda'],
];

function withCoinNames(state: GameState, sample: GameState): GameState {
  const renamed = Object.entries(OLD_COIN_NAMES).filter(
    ([id, old]) => state.gems[id]?.name === old && sample.gems[id] !== undefined,
  );
  if (renamed.length === 0) {
    return state;
  }
  const reworded = (words: string) =>
    OLD_COIN_WORDS.reduce((text, [old, now]) => text.split(old).join(now), words);
  return {
    ...state,
    gems: {
      ...state.gems,
      ...Object.fromEntries(
        renamed.flatMap(([id]) => {
          const gem = state.gems[id];
          const fresh = sample.gems[id];
          return gem && fresh
            ? [[id, { ...gem, name: fresh.name, description: fresh.description }]]
            : [];
        }),
      ),
    },
    places: Object.fromEntries(
      Object.entries(state.places).map(([id, place]) => [
        id,
        { ...place, description: reworded(place.description), notes: reworded(place.notes) },
      ]),
    ),
  };
}

const GROUP_QUESTS = ['quest_mine_riches', 'quest_foreman_book', 'quest_weavers_door'];
const GROUP_REPUTATION_QUESTS = ['quest_letter', 'quest_reed_beds'];

function withNewNote(map: BattleMap, sample: BattleMap | undefined, person: string): BattleMap {
  const old = OLD_PEOPLE_NOTES[person] ?? OLD_PEOPLE_NOTES[map.id];
  const fresh = sample?.people.find((each) => each.id === person)?.note;
  if (!old || !fresh) {
    return map;
  }
  const people = map.people.map((each) =>
    each.id === person && each.note === old ? { ...each, note: fresh } : each,
  );
  return people.some((each, index) => each !== map.people[index]) ? { ...map, people } : map;
}

const ENDING_MONSTERS = [
  'monster_order_soldier',
  'monster_order_crossbow',
  'monster_order_captain',
];

function withEndings(state: GameState, sample: GameState): GameState {
  const monsters = ENDING_MONSTERS.filter((id) => !(id in state.monsters) && id in sample.monsters);
  const family = sample.monsterFamilies.family_monster_order;
  const lake = sample.maps[ORDER_LAKE_ID];
  const mine = state.places.place_old_mine;
  const notes = sample.places.place_old_mine?.notes;
  const renote = mine && notes && mine.notes === OLD_MINE_NOTES;
  const addsFamily = family && !(family.id in state.monsterFamilies);
  const addsLake = lake && !(ORDER_LAKE_ID in state.maps);
  if (monsters.length === 0 && !addsFamily && !addsLake && !renote) {
    return state;
  }
  return {
    ...state,
    monsters: {
      ...state.monsters,
      ...Object.fromEntries(
        monsters.flatMap((id) => {
          const monster = sample.monsters[id];
          return monster ? [[id, monster]] : [];
        }),
      ),
    },
    monsterFamilies: addsFamily
      ? { ...state.monsterFamilies, [family.id]: family }
      : state.monsterFamilies,
    maps: addsLake ? { ...state.maps, [ORDER_LAKE_ID]: lake } : state.maps,
    places: renote ? { ...state.places, [mine.id]: { ...mine, notes } } : state.places,
  };
}

function withGroupQuests(state: GameState, sample: GameState): GameState {
  const added = GROUP_QUESTS.flatMap((id) => {
    const quest = sample.quests[id];
    return quest && !(id in state.quests) && (quest.giver === null || quest.giver.map in state.maps)
      ? [quest]
      : [];
  });
  const reputed = GROUP_REPUTATION_QUESTS.flatMap((id) => {
    const quest = state.quests[id];
    const reputation = sample.quests[id]?.reputation;
    return quest && reputation && quest.reputation === undefined ? [{ ...quest, reputation }] : [];
  });
  const maps = Object.fromEntries(
    Object.entries(state.maps).map(([id, map]) => {
      const fresh = sample.maps[id];
      const given = added.some((quest) => quest.giver?.map === id) ? withGivers(map, fresh) : map;
      const noted = ['person_mayor', 'person_1'].reduce(
        (each, person) => withNewNote(each, fresh, person),
        given,
      );
      return [id, noted];
    }),
  );
  const changedMaps = Object.entries(maps).some(([id, map]) => map !== state.maps[id]);
  if (added.length === 0 && reputed.length === 0 && !changedMaps) {
    return state;
  }
  return {
    ...state,
    maps: changedMaps ? maps : state.maps,
    quests: {
      ...state.quests,
      ...Object.fromEntries([...added, ...reputed].map((quest) => [quest.id, quest])),
    },
  };
}
