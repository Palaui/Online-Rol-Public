import {
  purpleParty,
  referenceParty,
  seasoned,
  valleyBest,
  veteran,
} from '../../src/content/referenceParty.ts';
import { type DungeonOdds, estimateDungeon } from '../../src/core/fight/dungeonRun.ts';
import type { Tile } from '../../src/core/map/battleMap.ts';
import { seededRandom } from '../../src/core/random.ts';
import type { MonsterGroup } from '../../src/core/state/fightOpening.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { newPieceFor } from '../../src/core/state/pieces.ts';
import { DUNGEON_RUNS, withDungeonRooms } from './dungeonRuns.ts';
import { PLAY_STYLES, playJourney, type StageReport } from './journey.ts';
import { winRate } from './winRate.ts';

export type Tier = 'start' | 'seasoned' | 'veteran' | 'blue' | 'purple';

export interface Party {
  readonly tier: Tier;
  readonly rooms?: boolean;
  readonly family?: boolean;
}

export type BalanceJob =
  | {
      readonly kind: 'dungeon';
      readonly party: Party;
      readonly dungeon: string;
      readonly runs: number;
      readonly seed: number;
    }
  | {
      readonly kind: 'match';
      readonly party: Party;
      readonly map: string;
      readonly monsters?: readonly MonsterGroup[];
      readonly partyAt?: Tile;
      readonly runs: number;
      readonly seed: number;
    }
  | {
      readonly kind: 'journey';
      readonly style: string;
      readonly runs: number;
      readonly seed: number;
    };

export type JourneyStage = Omit<StageReport, 'state'>;

export type BalanceResult = DungeonOdds | number | readonly JourneyStage[];

const TIERS: Readonly<Record<Tier, (state: GameState) => GameState>> = {
  start: (state) => state,
  seasoned,
  veteran,
  blue: valleyBest,
  purple: purpleParty,
};

const FAMILY_WEAPONS: Readonly<Record<string, string>> = {
  character_nil: 'weapon_daze_mace_blue',
  character_lluc: 'weapon_siege_crossbow_blue',
  character_greta: 'weapon_fire_staff_blue',
  character_berta: 'weapon_returning_spear_blue',
};

function withFamilyWeapons(state: GameState): GameState {
  return {
    ...state,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => {
        const weapon = FAMILY_WEAPONS[id];
        const piece = weapon ? newPieceFor(state, { kind: 'weapon', weapon }) : null;
        return [
          id,
          piece?.kind === 'weapon'
            ? { ...character, weapons: [piece, ...character.weapons.slice(1)] }
            : character,
        ];
      }),
    ),
  };
}

export function partyOf(party: Party): GameState {
  const base = referenceParty();
  const geared = TIERS[party.tier](party.rooms ? withDungeonRooms(base) : base);
  return party.family ? withFamilyWeapons(geared) : geared;
}

function journeyOf(style: string, runs: number, seed: number): JourneyStage[] {
  const chosen = PLAY_STYLES.find((each) => each.name === style);
  const stages: JourneyStage[] = [];
  playJourney(
    seededRandom(seed),
    runs,
    ({ state: _, ...report }) => {
      stages.push(report);
    },
    chosen,
  );
  return stages;
}

export function runJob(job: BalanceJob): BalanceResult {
  switch (job.kind) {
    case 'dungeon': {
      const state = partyOf(job.party);
      return estimateDungeon(
        state,
        Object.keys(state.characters),
        DUNGEON_RUNS[job.dungeon] ?? [],
        seededRandom(job.seed),
        job.runs,
      );
    }
    case 'match':
      return winRate(
        partyOf(job.party),
        {
          map: job.map,
          ...(job.monsters ? { monsters: job.monsters } : {}),
          ...(job.partyAt ? { partyAt: job.partyAt } : {}),
        },
        job.runs,
        seededRandom(job.seed),
      );
    case 'journey':
      return journeyOf(job.style, job.runs, job.seed);
  }
}
