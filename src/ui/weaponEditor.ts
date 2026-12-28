import { text } from '../content/text/texts.ts';
import { weaponCopies } from '../core/gems/copies.ts';
import {
  LARGEST_WEAPON_VALUE,
  LONGEST_NAME,
  LONGEST_RANGE,
  MOST_WEAPON_GEM_SLOTS,
  type WeaponDraft,
  weaponProblems,
} from '../core/gems/editing.ts';
import {
  copiesToMerge,
  DAMAGE_KINDS,
  type DamageKind,
  damageKind,
  isWeaponGem,
  WEAPON_ICONS,
} from '../core/gems/gems.ts';
import { FIRST_FACE, LAST_FACE } from '../core/gems/merging.ts';
import type { Store } from '../core/state/store.ts';
import { element, escapedHtml } from './dom.ts';
import { openPanel, rarityChoices } from './editorPanel.ts';
import { evolutionTable } from './evolutionTable.ts';
import { choices, field, selectList, stepper, textInput } from './formControls.ts';
import { weaponIconSvg } from './gemIcon.ts';
import { pieceSetField } from './pieceSetField.ts';
import { rarityColor } from './rarityColors.ts';
import { nameClash, nextRarityTools } from './rarityTools.ts';

const NEW_WEAPON: WeaponDraft = {
  name: '',
  rarity: 0,
  baseAttack: 1,
  armourClassReduction: 0,
  gemSlots: 1,
  range: 1,
  icon: 'sword',
  evolutions: [],
  gems: [],
};

export function openWeaponEditor(root: HTMLElement, store: Store, id?: string): void {
  const existing = id === undefined ? undefined : store.getState().weapons[id];
  let draft: WeaponDraft = existing ?? NEW_WEAPON;
  const panel = openPanel(
    root,
    text(existing ? 'editor_weapon_edit' : 'editor_weapon_new'),
    () => store.dispatch({ type: 'saveWeapon', weapon: draft, id }),
    id === undefined
      ? undefined
      : {
          copies: weaponCopies(store.getState(), id),
          onDelete: () => store.dispatch({ type: 'deleteWeapon', id }),
        },
  );
  const refresh = () =>
    panel.refresh(
      weaponIconSvg(draft.rarity, draft.name, draft.icon),
      weaponProblems(store.getState(), draft, id),
    );
  const clash = element('small', 'field__hint field__warning');
  const showClash = () => {
    clash.textContent = nameClash(store.getState(), draft.name, { kind: 'weapon', id });
  };
  const change = (next: Partial<WeaponDraft>) => {
    draft = { ...draft, ...next };
    refresh();
    showClash();
  };
  const copies = element('p', 'field__hint');
  const showCopies = () => {
    const value = copiesToMerge(draft);
    copies.textContent = value ? text('copies_by_rarity', { value }) : text('copies_no_merge');
  };
  const evolution = element('div', 'evolution');
  const showEvolutions = () => {
    const others = Object.values(store.getState().weapons).filter((weapon) => weapon.id !== id);
    const options = [
      { value: null, label: text('evolution_none'), content: text('evolution_none') },
      ...others.map((weapon) => ({
        value: weapon.id as string | null,
        label: weapon.name,
        content: `${weaponIconSvg(weapon.rarity, weapon.name, weapon.icon)}<span>${escapedHtml(weapon.name)}</span>`,
        color: rarityColor(weapon.rarity),
      })),
    ];
    const setRows = (evolutions: WeaponDraft['evolutions']) => {
      change({ evolutions });
      showEvolutions();
    };
    const only = draft.evolutions.length === 1 ? (draft.evolutions[0]?.weapon ?? null) : null;
    evolution.replaceChildren(
      choices(options, draft.evolutions.length === 0 ? null : only, (weapon) =>
        setRows(weapon === null ? [] : [{ from: FIRST_FACE, to: LAST_FACE, weapon }]),
      ),
      ...(draft.evolutions.length > 0
        ? [
            evolutionTable(
              others,
              draft.evolutions.map(({ from, to, weapon }) => ({ from, to, into: weapon })),
              (rows) => setRows(rows.map(({ from, to, into }) => ({ from, to, weapon: into }))),
            ),
          ]
        : []),
    );
  };
  const presetGems = element('div', 'steppers');
  const showGems = () => {
    const options = [
      { value: '', label: '—' },
      ...Object.values(store.getState().gems)
        .filter((gem) => isWeaponGem(gem.type))
        .map((gem) => ({ value: gem.id, label: gem.name })),
    ];
    const slots = Array.from({ length: draft.gemSlots }, (_, slot) => draft.gems[slot] ?? '');
    presetGems.replaceChildren(
      ...slots.map((chosen, slot) =>
        selectList(text('weapon_gem_slot', { value: slot + 1 }), options, chosen, (gem) =>
          change({
            gems: slots.map((each, at) => (at === slot ? gem : each)).filter(Boolean),
          }),
        ),
      ),
    );
  };
  const name = textInput(draft.name, LONGEST_NAME, (value) => change({ name: value }));
  name.setAttribute('aria-label', text('field_name'));
  panel.body.append(
    field(text('field_name'), element('div', 'field__stack', [name, clash])),
    field(
      text('field_rarity'),
      rarityChoices(draft.rarity, (rarity) => {
        change({ rarity });
        showCopies();
      }),
    ),
    field(
      text('field_weapon_icon'),
      choices(
        WEAPON_ICONS.map((icon) => ({
          value: icon,
          label: text(`weapon_icon_${icon}`),
          content: weaponIconSvg(0, text(`weapon_icon_${icon}`), icon),
        })),
        draft.icon,
        (icon) => change({ icon }),
      ),
    ),
    element('div', 'steppers', [
      stepper(text('field_attack'), draft.baseAttack, 0, LARGEST_WEAPON_VALUE, (baseAttack) =>
        change({ baseAttack }),
      ),
      stepper(
        text('field_armour_class_reduction'),
        draft.armourClassReduction,
        0,
        LARGEST_WEAPON_VALUE,
        (armourClassReduction) => change({ armourClassReduction }),
      ),
      stepper(text('field_gem_slots'), draft.gemSlots, 0, MOST_WEAPON_GEM_SLOTS, (gemSlots) => {
        change({ gemSlots, gems: draft.gems.slice(0, gemSlots) });
        showGems();
      }),
      stepper(text('field_range'), draft.range, 1, LONGEST_RANGE, (range) => change({ range })),
    ]),
    field(
      text('field_weapon_ranged'),
      choices<DamageKind>(
        DAMAGE_KINDS.map((kind) => ({
          value: kind,
          label: text(`damage_kind_${kind}`),
          content: text(`damage_kind_${kind}`),
        })),
        damageKind(draft),
        (kind) => {
          const { ranged: _, magic: __, ...rest } = draft;
          draft =
            kind === 'melee'
              ? rest
              : kind === 'ranged'
                ? { ...rest, ranged: true }
                : { ...rest, ranged: true, magic: true };
          change({});
        },
      ),
      text('weapon_ranged_hint'),
    ),
    field(text('field_weapon_gems'), presetGems, text('weapon_gems_hint')),
    field(text('field_evolution'), evolution, text('weapon_evolution_hint')),
    field(text('field_copies'), copies),
    field(
      text('field_random_loot'),
      choices(
        [
          { value: true, label: text('choice_yes'), content: text('choice_yes') },
          { value: false, label: text('choice_no'), content: text('choice_no') },
        ],
        draft.randomLoot !== false,
        (randomLoot) => change({ randomLoot }),
      ),
      text('random_loot_hint'),
    ),
    field(
      text('field_unique'),
      choices(
        [
          { value: true, label: text('choice_yes'), content: text('choice_yes') },
          { value: false, label: text('choice_no'), content: text('choice_no') },
        ],
        draft.unique === true,
        (unique) => {
          const { unique: _, ...rest } = draft;
          draft = unique ? { ...rest, unique: true } : rest;
          change({});
        },
      ),
      text('unique_hint'),
    ),
    pieceSetField(draft.set, (set) => {
      const { set: _, ...rest } = draft;
      draft = set ? { ...rest, set } : rest;
      change({});
    }),
    ...(existing ? [element('small', 'field__hint', [text('editor_changes_copies')])] : []),
    ...nextRarityTools(store, 'weapon', id, panel, (made) => openWeaponEditor(root, store, made)),
  );
  showClash();
  showGems();
  showEvolutions();
  showCopies();
  refresh();
  name.focus();
}
