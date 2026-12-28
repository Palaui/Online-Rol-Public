import { text } from '../content/text/texts.ts';
import { MOST_STARTING_SLOTS } from '../core/character/newCharacter.ts';
import { baseStats } from '../core/character/stats.ts';
import { LARGEST_BONUS, LONGEST_NAME } from '../core/gems/editing.ts';
import { STATS, type StatBonus } from '../core/gems/gems.ts';
import type { GameState, Monster } from '../core/state/gameState.ts';
import {
  LARGEST_CREATURE_SIZE,
  type MonsterDraft,
  monsterProblems,
  STARTING_MONSTER_SLOTS,
} from '../core/state/monsters.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { openPanel, rarityChoices } from './editorPanel.ts';
import { familyChoices } from './familyEditor.ts';
import { choices, field, stepper, textInput } from './formControls.ts';
import { gemIconSvg } from './gemIcon.ts';
import { statLabel } from './piecePresenter.ts';
import { problemText } from './problemText.ts';
import { rarityColor, rarityName } from './rarityColors.ts';
import { nextRarityTools } from './rarityTools.ts';
import { revealToggle } from './revealToggle.ts';

function coreIcon(state: GameState, monster: Monster): string {
  const core = monster.core && state.gems[monster.core.gem];
  return core ? gemIconSvg(core.type, core.rarity) : '';
}

export function openMonsterForm(root: HTMLElement, store: Store, id?: string): void {
  const existing = id === undefined ? undefined : store.getState().monsters[id];
  let draft: MonsterDraft = existing
    ? {
        name: existing.name,
        rarity: existing.rarity,
        passives: 0,
        skills: 0,
        family: existing.family,
      }
    : { name: '', rarity: 0, ...STARTING_MONSTER_SLOTS, family: null };
  let adjust: StatBonus = existing?.adjust ?? {};
  let size = existing?.size ?? 1;
  const panel = openPanel(
    root,
    text(existing ? 'editor_monster_edit' : 'editor_monster_new'),
    () =>
      id === undefined
        ? store.dispatch({ type: 'createMonster', monster: draft })
        : store.dispatch({
            type: 'saveMonster',
            id,
            details: {
              name: draft.name,
              rarity: draft.rarity,
              family: draft.family,
              adjust,
              size,
            },
          }),
    id === undefined
      ? undefined
      : { copies: 0, onDelete: () => store.dispatch({ type: 'deleteMonster', id }) },
  );
  const refresh = () =>
    panel.say(
      '',
      monsterProblems(draft).map((problem) => problemText(problem)),
    );
  const change = (next: Partial<MonsterDraft>) => {
    draft = { ...draft, ...next };
    refresh();
  };
  const name = textInput(draft.name, LONGEST_NAME, (value) => change({ name: value }));
  name.setAttribute('aria-label', text('field_name'));
  const slots = existing
    ? []
    : [
        element('div', 'steppers', [
          stepper(text('field_passive_slots'), draft.passives, 0, MOST_STARTING_SLOTS, (passives) =>
            change({ passives }),
          ),
          stepper(text('field_skill_slots'), draft.skills, 0, MOST_STARTING_SLOTS, (skills) =>
            change({ skills }),
          ),
        ]),
      ];
  const stats = existing
    ? (() => {
        const base = baseStats(store.getState(), existing);
        return [
          element('p', 'field__hint', [text('monster_stats_hint')]),
          element(
            'div',
            'steppers',
            STATS.map((stat) =>
              stepper(
                statLabel(stat),
                base[stat].value + (adjust[stat] ?? 0),
                base[stat].value - LARGEST_BONUS,
                base[stat].value + LARGEST_BONUS,
                (value) => {
                  adjust = { ...adjust, [stat]: value - base[stat].value };
                },
                (value) =>
                  value === base[stat].value
                    ? String(value)
                    : `${value} (${value > base[stat].value ? '+' : '−'}${Math.abs(value - base[stat].value)})`,
              ),
            ),
          ),
        ];
      })()
    : [];
  const copy =
    id === undefined || !existing
      ? []
      : [
          (() => {
            const duplicate = textButton('text-button', text('duplicate'), () => {
              store.dispatch({
                type: 'duplicateMonster',
                id,
                name: text('monster_copy_name', { name: existing.name }),
              });
              duplicate.closest('.catalogue')?.remove();
            });
            return element('div', 'party__tools', [duplicate]);
          })(),
        ];
  panel.body.append(
    field(text('field_name'), name),
    field(
      text('field_rarity'),
      rarityChoices(draft.rarity, (rarity) => change({ rarity })),
    ),
    field(
      text('field_family'),
      familyChoices(store.getState(), 'monster', draft.family, (family) => change({ family })),
    ),
    ...slots,
    ...(existing
      ? [
          field(
            text('field_creature_size'),
            choices(
              Array.from({ length: LARGEST_CREATURE_SIZE }, (_, index) => index + 1).map(
                (value) => ({
                  value,
                  label: text('monster_size', { value }),
                  content: text('monster_size', { value }),
                }),
              ),
              size,
              (chosen) => {
                size = chosen;
              },
            ),
            text('size_hint'),
          ),
        ]
      : []),
    ...stats,
    ...copy,
    ...nextRarityTools(store, 'monster', id, panel, (made) => openMonsterForm(root, store, made)),
  );
  refresh();
  name.focus();
}

export function monsterRow(
  root: HTMLElement,
  store: Store,
  state: GameState,
  monster: Monster,
  onOpen: () => void,
): HTMLElement {
  const row = button('catalogue__entry', monster.name, onOpen);
  row.style.borderColor = rarityColor(monster.rarity);
  const icon = element('span', 'catalogue__icon');
  icon.innerHTML = coreIcon(state, monster);
  row.append(
    icon,
    element('span', 'catalogue__text', [
      rarityName(monster.name, monster.rarity),
      element('small', '', [text('monster_label', { value: monster.rarity })]),
    ]),
  );
  const edit = button('round-button catalogue__edit', text('edit', { name: monster.name }), () =>
    openMonsterForm(root, store, monster.id),
  );
  edit.textContent = '✎';
  return element('div', 'catalogue__row', [
    row,
    edit,
    revealToggle(store, 'monster', monster.id, monster.name),
  ]);
}
