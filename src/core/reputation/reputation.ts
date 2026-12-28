import type { GameState } from '../state/gameState.ts';

export const FACTIONS = ['order', 'balance', 'rupture', 'vein', 'guilds'] as const;
export type Faction = (typeof FACTIONS)[number];

export type Reputation = Readonly<Partial<Record<Faction, number>>>;
export type ReputationShift = Readonly<Partial<Record<Faction, number>>>;

export const LOWEST_REPUTATION = -100;
export const HIGHEST_REPUTATION = 100;
export const LARGEST_SHIFT = 50;

export const STANDINGS = [
  'enemy',
  'hostile',
  'wary',
  'neutral',
  'friendly',
  'friend',
  'ally',
] as const;
export type Standing = (typeof STANDINGS)[number];

const FLOORS: readonly (readonly [Standing, number])[] = [
  ['ally', 60],
  ['friend', 30],
  ['friendly', 10],
  ['neutral', -9],
  ['wary', -29],
  ['hostile', -59],
];

export type ReputationAction =
  | { readonly type: 'shiftReputation'; readonly faction: Faction; readonly amount: number }
  | { readonly type: 'setReputation'; readonly faction: Faction; readonly points: number | null };

export function isFaction(value: unknown): value is Faction {
  return (FACTIONS as readonly unknown[]).includes(value);
}

export function standingOf(points: number): Standing {
  return FLOORS.find(([, floor]) => points >= floor)?.[0] ?? 'enemy';
}

export const GUILD_RANKS = [
  'F',
  'F+',
  'E',
  'E+',
  'D',
  'D+',
  'C',
  'C+',
  'B',
  'B+',
  'A',
  'A+',
  'S',
  'S+',
  'SS',
  'SS+',
  'SSS',
  'SSS+',
  'U',
  'U+',
  'U++',
] as const;
type GuildRank = (typeof GUILD_RANKS)[number];

const GUILD_RANK_WIDTH = 5;
export const LAST_GUILD_RANK = GUILD_RANKS.length - 1;

export function guildRankOf(points: number): number {
  return points >= HIGHEST_REPUTATION
    ? LAST_GUILD_RANK
    : Math.max(0, Math.min(LAST_GUILD_RANK - 1, Math.floor(points / GUILD_RANK_WIDTH)));
}

export function guildRankName(rank: number): GuildRank {
  return GUILD_RANKS[Math.max(0, Math.min(LAST_GUILD_RANK, rank))] ?? 'F';
}

export function guildRankFloor(rank: number): number {
  return rank >= LAST_GUILD_RANK ? HIGHEST_REPUTATION : Math.max(0, rank) * GUILD_RANK_WIDTH;
}

export function partyGuildRank(state: GameState): number {
  return guildRankOf(pointsOf(state, 'guilds'));
}

export function guildGain(partyRank: number, missionRank: number): number {
  const below = partyRank - missionRank;
  return below <= 0 ? 3 : below === 1 ? 2 : 1;
}

export function standingFor(faction: Faction, points: number): string {
  return faction === 'guilds' ? guildRankName(guildRankOf(points)) : standingOf(points);
}

export function knownFactions(state: GameState): Faction[] {
  return FACTIONS.filter((faction) => state.reputation[faction] !== undefined);
}

export function pointsOf(state: GameState, faction: Faction): number {
  return state.reputation[faction] ?? 0;
}

function clamped(points: number): number {
  return Math.max(LOWEST_REPUTATION, Math.min(HIGHEST_REPUTATION, Math.round(points)));
}

export function shiftFits(shift: ReputationShift): boolean {
  return Object.entries(shift).every(
    ([faction, amount]) =>
      isFaction(faction) &&
      typeof amount === 'number' &&
      Number.isInteger(amount) &&
      Math.abs(amount) <= LARGEST_SHIFT,
  );
}

export function withReputationShift(state: GameState, shift: ReputationShift): GameState {
  const moved = Object.entries(shift).filter(
    (entry): entry is [Faction, number] => isFaction(entry[0]) && typeof entry[1] === 'number',
  );
  if (moved.length === 0) {
    return state;
  }
  const reputation: Partial<Record<Faction, number>> = { ...state.reputation };
  for (const [faction, amount] of moved) {
    reputation[faction] = clamped((reputation[faction] ?? 0) + amount);
  }
  return { ...state, reputation };
}

export function reduceReputation(state: GameState, action: ReputationAction): GameState {
  if (state.profile !== 'master' || !isFaction(action.faction)) {
    return state;
  }
  if (action.type === 'shiftReputation') {
    return Number.isInteger(action.amount) && action.amount !== 0
      ? withReputationShift(state, { [action.faction]: action.amount })
      : state;
  }
  if (action.points === null) {
    const { [action.faction]: _, ...rest } = state.reputation;
    return action.faction in state.reputation ? { ...state, reputation: rest } : state;
  }
  if (!Number.isFinite(action.points)) {
    return state;
  }
  const points = clamped(action.points);
  return state.reputation[action.faction] === points
    ? state
    : { ...state, reputation: { ...state.reputation, [action.faction]: points } };
}
