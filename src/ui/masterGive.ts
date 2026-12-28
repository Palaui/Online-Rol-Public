import { text } from '../content/text/texts.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { openPanel } from './editorPanel.ts';
import { field, selectList } from './formControls.ts';
import { rarityLabel } from './rarityColors.ts';

function givable(state: GameState): { value: string; label: string; piece: NewPiece }[] {
  const gems = Object.values(state.gems).map((gem) => ({
    value: `gem:${gem.id}`,
    label: rarityLabel(gem.name, gem.rarity),
    piece: { kind: 'gem' as const, gem: gem.id },
    rarity: gem.rarity,
  }));
  const weapons = Object.values(state.weapons).map((weapon) => ({
    value: `weapon:${weapon.id}`,
    label: rarityLabel(weapon.name, weapon.rarity),
    piece: { kind: 'weapon' as const, weapon: weapon.id },
    rarity: weapon.rarity,
  }));
  return [...gems, ...weapons].sort(
    (a, b) => a.label.localeCompare(b.label, 'ca') || a.rarity - b.rarity,
  );
}

export function openGive(root: HTMLElement, store: Store, character: Character): void {
  const choices = givable(store.getState());
  let chosen: (typeof choices)[number] | undefined = choices[0];
  const panel = openPanel(
    root,
    text('master_give_title', { name: character.name }),
    () => {
      if (chosen) {
        store.dispatch({ type: 'giveLoot', character: character.id, pieces: [chosen.piece] });
      }
    },
    undefined,
    text('master_give'),
  );
  const full = !character.bank.includes(null);
  panel.body.append(
    field(
      text('master_give_pick'),
      selectList(
        text('master_give_pick'),
        choices.map(({ value, label }) => ({ value, label })),
        chosen?.value ?? '',
        (value) => {
          chosen = choices.find((each) => each.value === value);
        },
      ),
    ),
  );
  panel.say('', full ? [text('loot_bank_full', { value: 1, name: character.name })] : []);
}
