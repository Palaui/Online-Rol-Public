import { text } from '../content/text/texts.ts';
import type { ArenaChallenge } from '../core/map/challenges.ts';
import type { NewPiece } from '../core/state/actions.ts';
import { challengeOpen, challengesWon, keeperWithin } from '../core/state/arena.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { lootName } from './fightLoot.ts';
import {
  type DetailRow,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { rarityColor } from './rarityColors.ts';

function foesOf(state: GameState, challenge: ArenaChallenge): string {
  return challenge.monsters
    .map((group) => `${group.count} × ${state.monsters[group.template]?.name ?? '?'}`)
    .join(', ');
}

function rarityOf(state: GameState, piece: NewPiece): number | null {
  if (piece.kind === 'gem') {
    return state.gems[piece.gem]?.rarity ?? null;
  }
  return piece.kind === 'weapon' ? (state.weapons[piece.weapon]?.rarity ?? null) : null;
}

function prizeLines(state: GameState, challenge: ArenaChallenge): HTMLElement[] {
  const looks = Object.values(state.looks)
    .filter((look) => look.reward?.kind === 'arena' && look.reward.id === challenge.id)
    .map((look) => element('li', '', [text('arena_prize_look', { name: look.name })]));
  const pieces = challenge.rewards.map((piece) => {
    const name = element('strong', '', [lootName(state, piece)]);
    const rarity = rarityOf(state, piece);
    if (rarity !== null) {
      name.style.color = rarityColor(rarity);
    }
    return element('li', '', [name]);
  });
  return [...pieces, ...looks];
}

export function openArena(root: HTMLElement, store: Store, character: string, person: string) {
  openListDetail(root, store, 'arena-panel', (state, { close }) => {
    const keeper = keeperWithin(state, character, person);
    if (!keeper) {
      return null;
    }
    const won = challengesWon(state);
    const challenges = keeper.challenges ?? [];
    const rows: DetailRow[] = challenges.map((challenge, index) => {
      const done = won.includes(challenge.id);
      const open = challengeOpen(keeper, challenge.id, won);
      const row = { id: challenge.id, icon: String(index + 1), title: challenge.name };
      return {
        ...row,
        subtitle: foesOf(state, challenge),
        ...(done ? { mark: '✔' } : open ? {} : { mark: '🔒' }),
        dim: !open,
        detail: () => {
          const fight = textButton('text-button text-button--primary', text('arena_fight'), () => {
            close();
            store.dispatch({ type: 'startChallenge', character, person, challenge: challenge.id });
          });
          fight.disabled = !open;
          return [
            detailHero(
              row,
              done ? text('arena_prize_taken') : text('arena_hint_short'),
              String(index + 1),
            ),
            detailSection(text('arena_foes'), [
              element(
                'ul',
                'ld__facts',
                challenge.monsters.map((group) =>
                  element('li', '', [
                    `${group.count} × ${state.monsters[group.template]?.name ?? '?'}`,
                  ]),
                ),
              ),
            ]),
            detailSection(text(done ? 'arena_prize_won' : 'arena_prize_label'), [
              element('ul', 'ld__facts', prizeLines(state, challenge)),
            ]),
            detailActions([fight], open ? '' : text('arena_locked')),
          ];
        },
      };
    });
    return {
      title: keeper.name,
      head: [
        ...(keeper.says ? [element('p', 'ld__says', [`«${keeper.says}»`])] : []),
        element('p', 'field__hint', [text('arena_hint')]),
      ],
      rows,
      empty: text('arena_empty'),
    };
  });
}
