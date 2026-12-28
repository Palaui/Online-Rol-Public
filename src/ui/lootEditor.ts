import { type TextKey, text } from '../content/text/texts.ts';
import { GEM_TYPES, type GemType } from '../core/gems/gems.ts';
import {
  DIE_SIDES,
  type LootReward,
  type LootRow,
  lootProblems,
  MOST_REWARD_COUNT,
} from '../core/loot/loot.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { openPanel, RARITIES } from './editorPanel.ts';
import { choices, field, selectList, stepper, toggles } from './formControls.ts';
import { gemIconSvg } from './gemIcon.ts';
import { rangeText, rewardText } from './lootPresenter.ts';
import { typeLabel } from './piecePresenter.ts';
import { problemText } from './problemText.ts';
import { rarityColor, rarityLabel } from './rarityColors.ts';

type RewardKind = LootReward['kind'];
const REWARD_KINDS: readonly RewardKind[] = ['gem', 'randomGem', 'weapon', 'randomWeapon'];
const KIND_KEYS: Readonly<Record<RewardKind, TextKey>> = {
  gem: 'loot_kind_gem',
  randomGem: 'loot_kind_randomGem',
  weapon: 'loot_kind_weapon',
  randomWeapon: 'loot_kind_randomWeapon',
};

function rarityToggles(selected: readonly number[], onChange: (rarities: number[]) => void) {
  return toggles(
    RARITIES.map((rarity) => ({
      value: rarity,
      label: text('rarity_choice', { value: rarity }),
      content: String(rarity),
      color: rarityColor(rarity),
    })),
    selected,
    onChange,
  );
}

function rewardBuilder(state: GameState, onAdd: (reward: LootReward) => void): HTMLElement {
  let kind: RewardKind = 'randomGem';
  let gem = Object.keys(state.gems)[0] ?? '';
  let weapon = Object.keys(state.weapons)[0] ?? '';
  let types: GemType[] = [];
  let rarities: number[] = [];
  let count = 1;
  const details = element('div', 'loot__details');
  const showDetails = () => {
    const parts: HTMLElement[] = [];
    if (kind === 'gem') {
      parts.push(
        field(
          text('loot_piece'),
          selectList(
            text('loot_piece'),
            Object.values(state.gems).map((each) => ({
              value: each.id,
              label: rarityLabel(each.name, each.rarity),
            })),
            gem,
            (value) => {
              gem = value;
            },
          ),
        ),
      );
    }
    if (kind === 'weapon') {
      parts.push(
        field(
          text('loot_piece'),
          selectList(
            text('loot_piece'),
            Object.values(state.weapons).map((each) => ({
              value: each.id,
              label: rarityLabel(each.name, each.rarity),
            })),
            weapon,
            (value) => {
              weapon = value;
            },
          ),
        ),
      );
    }
    if (kind === 'randomGem') {
      parts.push(
        field(
          text('loot_types'),
          toggles(
            GEM_TYPES.map((type) => ({
              value: type,
              label: typeLabel(type),
              content: `${gemIconSvg(type, 0)}<span>${typeLabel(type)}</span>`,
            })),
            types,
            (value) => {
              types = value;
            },
          ),
        ),
      );
    }
    if (kind === 'randomGem' || kind === 'randomWeapon') {
      parts.push(
        field(
          text('loot_rarities'),
          rarityToggles(rarities, (value) => {
            rarities = value;
          }),
        ),
      );
    }
    details.replaceChildren(...parts);
  };
  const kinds = choices(
    REWARD_KINDS.map((each) => ({
      value: each,
      label: text(KIND_KEYS[each]),
      content: text(KIND_KEYS[each]),
    })),
    kind,
    (value) => {
      kind = value;
      showDetails();
    },
  );
  const add = textButton('text-button text-button--primary', text('loot_add'), () => {
    switch (kind) {
      case 'gem':
        onAdd({ kind, gem, count });
        return;
      case 'weapon':
        onAdd({ kind, weapon, count });
        return;
      case 'randomGem':
        onAdd({ kind, types: [...types], rarities: [...rarities], count });
        return;
      case 'randomWeapon':
        onAdd({ kind, rarities: [...rarities], count });
        return;
    }
  });
  showDetails();
  return element('div', 'loot__builder', [
    field(text('loot_kind'), kinds),
    details,
    stepper(text('loot_count'), count, 1, MOST_REWARD_COUNT, (value) => {
      count = value;
    }),
    element('div', 'party__tools', [add]),
  ]);
}

export function openLootEditor(root: HTMLElement, store: Store, monsterId: string): void {
  const state = store.getState();
  const monster = state.monsters[monsterId];
  if (!monster) {
    return;
  }
  let table: LootRow[] = [...monster.loot];
  let building: number | null = null;
  const panel = openPanel(root, `${text('loot_editor_title')} · ${monster.name}`, () =>
    store.dispatch({ type: 'saveLoot', id: monsterId, table }),
  );
  const refresh = () =>
    panel.say(
      '',
      lootProblems(state, table).map((problem) => problemText(problem)),
    );
  const setRow = (index: number, row: LootRow) => {
    table = table.map((each, at) => (at === index ? row : each));
  };
  const render = () => {
    const rows = table.map((row, index) => {
      const rewards = row.rewards.map((reward, rewardIndex) =>
        element('div', 'loot__reward', [
          element('span', '', [rewardText(state, reward)]),
          (() => {
            const remove = button(
              'round-button',
              text('loot_remove_reward', { name: rewardText(state, reward) }),
              () => {
                setRow(index, {
                  ...row,
                  rewards: row.rewards.filter((_, at) => at !== rewardIndex),
                });
                render();
              },
            );
            remove.textContent = '×';
            return remove;
          })(),
        ]),
      );
      const builder =
        building === index
          ? [
              rewardBuilder(state, (reward) => {
                setRow(index, { ...row, rewards: [...row.rewards, reward] });
                building = null;
                render();
              }),
            ]
          : [
              textButton('text-button', `+ ${text('loot_add_reward')}`, () => {
                building = index;
                render();
              }),
            ];
      return element('div', 'loot__row', [
        element('header', 'loot__row-header', [
          element('strong', '', [rangeText(row)]),
          textButton('text-button text-button--danger', text('loot_remove_row'), () => {
            table = table.filter((_, at) => at !== index);
            render();
          }),
        ]),
        element('div', 'steppers', [
          stepper(text('loot_from'), row.from, 1, DIE_SIDES, (from) => {
            setRow(index, { ...(table[index] ?? row), from });
            render();
          }),
          stepper(text('loot_to'), row.to, 1, DIE_SIDES, (to) => {
            setRow(index, { ...(table[index] ?? row), to });
            render();
          }),
        ]),
        ...(rewards.length > 0
          ? rewards
          : [element('small', 'field__hint', [text('loot_nothing')])]),
        ...builder,
      ]);
    });
    const addRow = textButton('text-button', `+ ${text('loot_add_row')}`, () => {
      const start = Math.min(DIE_SIDES, Math.max(0, ...table.map((row) => row.to)) + 1);
      table = [...table, { from: start, to: DIE_SIDES, rewards: [] }];
      render();
    });
    panel.body.replaceChildren(...rows, element('div', 'party__tools', [addRow]));
    refresh();
  };
  render();
}
