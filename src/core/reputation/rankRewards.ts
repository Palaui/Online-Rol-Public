import { type HomeRoom, withHomeEarned } from '../home/homeLevels.ts';
import { withoutReward } from '../quests/quests.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { newPieceFor } from '../state/pieces.ts';
import { partyGuildRank } from './reputation.ts';

const FAMILY_WEAPON_RANK = 1;
const BLUE = 2;
const PURPLE = 3;

const FAMILY_WEAPON_REWARDS: readonly { readonly rank: number; readonly rarity: number }[] = [
  { rank: FAMILY_WEAPON_RANK, rarity: BLUE },
  { rank: 2, rarity: BLUE },
  { rank: 3, rarity: PURPLE },
];

export function familyWeaponRank(rank: number): boolean {
  return FAMILY_WEAPON_REWARDS.some((reward) => reward.rank === rank);
}

const HOME_RANK_REWARDS: Readonly<Record<number, readonly HomeRoom[]>> = {
  1: ['storage', 'garden'],
  2: ['alchemy'],
};

export function homeRewardRank(room: HomeRoom, level: number): number | null {
  if (level !== 1) {
    return null;
  }
  const found = Object.entries(HOME_RANK_REWARDS).find(([, rooms]) => rooms.includes(room));
  return found ? Number(found[0]) : null;
}

function withHomeRankRewards(before: GameState, after: GameState): GameState {
  const was = partyGuildRank(before);
  const now = partyGuildRank(after);
  return Object.entries(HOME_RANK_REWARDS)
    .filter(([rank]) => was < Number(rank) && Number(rank) <= now)
    .flatMap(([, rooms]) => rooms)
    .reduce((state, room) => withHomeEarned(state, room, 1), after);
}

export function rankRewardKey(rank: number): string {
  return `rank:${rank}`;
}

export function isRankReward(key: string): boolean {
  return key.startsWith('rank:');
}

export function familyWeapons(state: GameState, rarity = BLUE): Piece[] {
  return Object.values(state.weapons)
    .filter(
      (weapon) =>
        weapon.rarity === rarity && weapon.gems.some((gem) => state.gems[gem]?.bound === true),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
    .flatMap((weapon) => {
      const piece = newPieceFor(state, { kind: 'weapon', weapon: weapon.id });
      return piece ? [piece] : [];
    });
}

function weaponsHeld(state: GameState, character: string): ReadonlySet<string> {
  const being = state.characters[character];
  return new Set(
    [...(being?.weapons ?? []), ...(being?.bank ?? [])].flatMap((piece) =>
      piece?.kind === 'weapon' ? [piece.weapon] : [],
    ),
  );
}

function withFamilyWeaponReward(state: GameState, rank: number, rarity: number): GameState {
  const key = rankRewardKey(rank);
  const offered = familyWeapons(state, rarity);
  const cleared = Object.keys(state.characters).reduce(
    (current, character) => withoutReward(current, character, key),
    state,
  );
  return {
    ...cleared,
    rewards: {
      ...cleared.rewards,
      ...Object.fromEntries(
        Object.keys(state.characters).flatMap((character) => {
          const held = weaponsHeld(state, character);
          const choices = offered.filter(
            (piece) => piece.kind !== 'weapon' || !held.has(piece.weapon),
          );
          return choices.length === 0
            ? []
            : [
                [
                  character,
                  [
                    ...(cleared.rewards[character] ?? []),
                    { quest: key, simple: [], choices: [choices] },
                  ],
                ],
              ];
        }),
      ),
    },
  };
}

export function withRankRewards(before: GameState, rewarded: GameState): GameState {
  const after = withHomeRankRewards(before, rewarded);
  const given = after.progress.rankRewards ?? [];
  const was = partyGuildRank(before);
  const now = partyGuildRank(after);
  const due = FAMILY_WEAPON_REWARDS.filter(
    (reward) => was < reward.rank && reward.rank <= now && !given.includes(reward.rank),
  ).filter((reward) => familyWeapons(after, reward.rarity).length > 0);
  if (due.length === 0) {
    return after;
  }
  const granted = due.reduce(
    (state, reward) => withFamilyWeaponReward(state, reward.rank, reward.rarity),
    after,
  );
  return {
    ...granted,
    progress: { ...granted.progress, rankRewards: [...given, ...due.map((reward) => reward.rank)] },
  };
}
