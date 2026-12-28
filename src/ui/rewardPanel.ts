import { text } from '../content/text/texts.ts';
import { mayRestyle } from '../core/character/look.ts';
import { isDevice } from '../core/gems/devices.ts';
import { needsRoll, outcomeFor } from '../core/gems/merging.ts';
import { rollDie } from '../core/loot/loot.ts';
import {
  afterMerges,
  canMerge,
  claimOutcome,
  type Mergeable,
  mergeableIn,
  type RewardMerge,
  rewardRule,
  worn,
} from '../core/quests/claim.ts';
import { type PendingReward, rewardsOf } from '../core/quests/quests.ts';
import { isRankReward } from '../core/reputation/rankRewards.ts';
import type { Character, GameState, Piece } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { describePiece } from './piecePresenter.ts';
import { openSheet } from './sheetMenu.ts';

const NOT_PICKED = -1;

function pieceName(state: GameState, piece: Piece): string {
  return describePiece(state, piece)?.name ?? '?';
}

function questName(state: GameState, reward: PendingReward): string {
  return isRankReward(reward.quest)
    ? text('reward_rank_weapon')
    : (state.quests[reward.quest]?.name ?? reward.quest);
}

function picked(reward: PendingReward, picks: readonly number[]): Piece[] {
  return [
    ...reward.simple,
    ...reward.choices.flatMap((choice, index) => {
      const piece = choice[picks[index] ?? NOT_PICKED];
      return piece ? [piece] : [];
    }),
  ];
}

function mergeLabel(state: GameState, wanted: Mergeable): string {
  const rule = rewardRule(state, wanted);
  if (!rule) {
    return '';
  }
  const into = needsRoll(rule)
    ? rule.outcomes
        .map((outcome) =>
          text('evolution_outcome', {
            name: outcome.into.piece.name,
            from: outcome.from,
            to: outcome.to,
          }),
        )
        .join(', ')
    : (rule.outcomes[0]?.into.piece.name ?? '?');
  return text('reward_merge', { count: rule.cost, name: rule.merging.piece.name, into });
}

function mergeDone(state: GameState, merge: RewardMerge): string {
  const rule = rewardRule(state, merge);
  const into = rule && outcomeFor(rule, merge.face);
  if (!rule || !into) {
    return '';
  }
  return needsRoll(rule)
    ? text('reward_merged_roll', { name: into.piece.name, face: merge.face })
    : text('reward_merged', { name: into.piece.name });
}

function problemText(problem: string): string {
  switch (problem) {
    case 'pick_each':
      return text('reward_pick_each');
    case 'no_room':
      return text('reward_no_room');
    case 'cannot_merge':
      return text('reward_cannot_merge');
    default:
      return '';
  }
}

function openRewardPanel(
  root: HTMLElement,
  store: Store,
  characterId: string,
  quest: string,
): void {
  let picks: number[] = [];
  let merges: RewardMerge[] = [];
  const body = element('div', 'reward-panel');
  let closeSheet = () => {};
  const render = () => {
    const state = store.getState();
    const character = state.characters[characterId];
    const reward = rewardsOf(state, characterId).find((each) => each.quest === quest);
    if (!character || !reward) {
      closeSheet();
      return;
    }
    if (picks.length !== reward.choices.length) {
      picks = reward.choices.map(() => NOT_PICKED);
    }
    const coming = picked(reward, picks);
    const now = afterMerges(state, character, coming, merges) ?? {
      character,
      incoming: coming,
    };
    const mergeable = mergeableIn(now).filter((wanted) => canMerge(state, now, wanted));
    const outcome = claimOutcome(state, { character: characterId, quest, picks, merges });
    const take = textButton('text-button text-button--primary', text('reward_take'), () =>
      store.dispatch({
        type: 'claimReward',
        character: characterId,
        quest,
        picks,
        merges,
        at: Date.now(),
      }),
    );
    take.disabled = typeof outcome === 'string';
    const free = now.character.bank.filter((piece) => piece === null).length;
    body.replaceChildren(
      ...(reward.simple.length > 0
        ? [
            element('h3', '', [text('quest_rewards_simple')]),
            element(
              'ul',
              'book__facts',
              reward.simple.map((piece) => element('li', '', [pieceName(state, piece)])),
            ),
          ]
        : []),
      ...reward.choices.flatMap((choice, group) => [
        element('h3', '', [text('quest_rewards_choice')]),
        element(
          'div',
          'look-grants',
          choice.map((piece, index) => {
            const option = textButton('choice', pieceName(state, piece), () => {
              picks = picks.map((each, at) => (at === group ? index : each));
              merges = [];
              render();
            });
            option.setAttribute('aria-pressed', String(picks[group] === index));
            return option;
          }),
        ),
      ]),
      element('h3', '', [text('reward_merge_title')]),
      element('p', 'field__hint', [
        mergeable.length > 0 || merges.length > 0
          ? text('reward_merge_hint')
          : text('reward_merge_none'),
      ]),
      element('div', 'look-grants', [
        ...mergeable.map((wanted) =>
          textButton('choice', mergeLabel(state, wanted), () => {
            const rule = rewardRule(state, wanted);
            merges = [
              ...merges,
              {
                ...wanted,
                face: rule && needsRoll(rule) ? rollDie(Math.random) : 1,
                reason: text('merge_reason', { name: rule?.merging.piece.name ?? '' }),
              },
            ];
            render();
          }),
        ),
        ...(merges.length > 0
          ? [
              textButton('choice', text('reward_merge_undo'), () => {
                merges = [];
                render();
              }),
            ]
          : []),
      ]),
      ...(merges.length > 0
        ? [
            element(
              'ul',
              'book__facts',
              merges.map((merge) => element('li', '', [mergeDone(state, merge)])),
            ),
          ]
        : []),
      element('p', 'field__hint', [
        text('reward_room', {
          free,
          need: worn(
            state,
            now.character,
            now.incoming.filter((piece) => !isDevice(piece)),
          ).incoming.length,
        }),
      ]),
      ...(typeof outcome === 'string'
        ? [element('p', 'editor__problems', [problemText(outcome)])]
        : []),
      element('footer', 'editor__footer', [take]),
    );
  };
  render();
  const unsubscribe = store.subscribe(render);
  closeSheet = openSheet(
    root,
    text('reward_title', { name: store.getState().quests[quest]?.name ?? quest }),
    [body],
    unsubscribe,
  );
}

export function renderRewards(
  root: HTMLElement,
  store: Store,
  state: GameState,
  character: Character,
): HTMLElement[] {
  const rewards = rewardsOf(state, character.id);
  if (rewards.length === 0) {
    return [];
  }
  const isMaster = state.profile === 'master';
  const mayTake = mayRestyle(state, character.id);
  return [
    element('section', 'section rewards', [
      element('header', 'section__header', [element('h2', '', [text('rewards_title')])]),
      element(
        'div',
        'look-grants',
        rewards.flatMap((reward) => [
          ...(mayTake
            ? [
                textButton(
                  'text-button text-button--primary',
                  text('reward_open', { name: questName(state, reward) }),
                  () => openRewardPanel(root, store, character.id, reward.quest),
                ),
              ]
            : [element('span', '', [questName(state, reward)])]),
          ...(isMaster
            ? [
                textButton('text-button text-button--danger', text('reward_expire'), () =>
                  store.dispatch({
                    type: 'expireReward',
                    character: character.id,
                    quest: reward.quest,
                  }),
                ),
              ]
            : []),
        ]),
      ),
    ]),
  ];
}
