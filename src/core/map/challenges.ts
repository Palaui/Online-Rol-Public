import type { NewPiece } from '../state/actions.ts';
import type { MonsterGroup } from '../state/fightOpening.ts';

export interface ArenaChallenge {
  readonly id: string;
  readonly name: string;
  readonly monsters: readonly MonsterGroup[];
  readonly rewards: readonly NewPiece[];
}

const MOST_CHALLENGES = 12;
const MOST_CHALLENGE_GROUPS = 6;
const MOST_CHALLENGE_REWARDS = 4;
const LONGEST_CHALLENGE_NAME = 40;

export function challengesFit(challenges: unknown): boolean {
  if (!Array.isArray(challenges) || challenges.length > MOST_CHALLENGES) {
    return false;
  }
  return challenges.every((challenge: Partial<ArenaChallenge>) => {
    const name = typeof challenge?.name === 'string' ? challenge.name.trim() : '';
    return (
      typeof challenge?.id === 'string' &&
      challenge.id.length > 0 &&
      name.length > 0 &&
      name.length <= LONGEST_CHALLENGE_NAME &&
      Array.isArray(challenge.monsters) &&
      challenge.monsters.length > 0 &&
      challenge.monsters.length <= MOST_CHALLENGE_GROUPS &&
      challenge.monsters.every(
        (group) =>
          typeof group?.template === 'string' && Number.isInteger(group.count) && group.count >= 1,
      ) &&
      Array.isArray(challenge.rewards) &&
      challenge.rewards.length <= MOST_CHALLENGE_REWARDS
    );
  });
}
