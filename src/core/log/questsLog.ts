import { newlyEarned } from '../character/lookRewards.ts';
import { chosenPieces } from '../quests/claim.ts';
import { allStepsDone, stepChecks, stepDone } from '../quests/steps.ts';
import { FACTIONS, guildRankName, guildRankOf, standingFor } from '../reputation/reputation.ts';
import type { Action } from '../state/actions.ts';
import type { GameState } from '../state/gameState.ts';
import { type Line, line } from './logLine.ts';

export function earnedLines(before: GameState, after: GameState, action: Action): Line[] {
  return newlyEarned(before, after, action).map((look) => line('look_earned', { name: look.name }));
}

export function questLines(before: GameState, after: GameState): Line[] {
  if (
    before.maps === after.maps &&
    before.progress === after.progress &&
    before.questSteps === after.questSteps
  ) {
    return [];
  }
  return Object.values(after.quests).flatMap((quest) => {
    if (after.questLog[quest.id] !== 'active') {
      return [];
    }
    const justDone = quest.steps.filter(
      (step) => stepDone(after, quest, step) && !stepDone(before, quest, step),
    );
    const steps = justDone.map((step) => line('quest_step', { name: quest.name, step: step.text }));
    const giver = quest.giver;
    const atGiver = justDone.some((step) =>
      stepChecks(step).some(
        (check) =>
          check.kind === 'talk' &&
          giver !== null &&
          check.map === giver.map &&
          check.person === giver.person,
      ),
    );
    const ready =
      allStepsDone(after, quest) && !allStepsDone(before, quest)
        ? [line(atGiver ? 'quest_ready_here' : 'quest_ready', { name: quest.name })]
        : [];
    return [...steps, ...ready];
  });
}

export function reputationLines(before: GameState, after: GameState): Line[] {
  if (before.reputation === after.reputation) {
    return [];
  }
  return FACTIONS.flatMap((faction) => {
    const was = before.reputation[faction];
    const now = after.reputation[faction];
    if (now === undefined || now === was) {
      return [];
    }
    const standing = standingFor(faction, now);
    const climbed =
      faction === 'guilds' && guildRankOf(now) > guildRankOf(was ?? 0)
        ? [line('guild_rank_up', { rank: guildRankName(guildRankOf(now)) })]
        : [];
    if (was === undefined) {
      return [line('faction_met', { faction, standing, points: now }), ...climbed];
    }
    const amount = now - was;
    return [
      line('reputation', {
        faction,
        standing,
        points: now,
        amount: amount > 0 ? `+${amount}` : String(amount),
      }),
      ...climbed,
    ];
  });
}

export function questsLines(before: GameState, after: GameState, action: Action): Line[] | null {
  switch (action.type) {
    case 'acceptQuest': {
      const quest = after.quests[action.quest];
      return quest ? [line('quest_taken', { name: quest.name })] : [];
    }
    case 'completeQuest': {
      const quest = after.quests[action.quest];
      return quest ? [line('quest_done', { name: quest.name })] : [];
    }
    case 'claimReward': {
      const quest = after.quests[action.quest];
      const who = after.characters[action.character];
      const reward = before.rewards[action.character]?.find((each) => each.quest === action.quest);
      const pieces = reward ? (chosenPieces(reward, action.picks) ?? []) : [];
      return quest && who
        ? [line('reward_taken', { who: who.name, name: quest.name }, { pieces })]
        : [];
    }
    default:
      return null;
  }
}
