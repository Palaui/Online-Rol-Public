import { type TextKey, text } from '../content/text/texts.ts';
import {
  LOOK_KINDS,
  type LookKind,
  type LookReward,
  specialStyles,
} from '../core/character/look.ts';
import { type LookDraft, lookProblems } from '../core/character/lookEditing.ts';
import { LONGEST_NAME } from '../core/gems/editing.ts';
import type { Store } from '../core/state/store.ts';
import { button, element } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { choices, field, selectList, textInput } from './formControls.ts';
import { lookPreview, styleLabel } from './lookPanel.ts';
import { rarityLabel } from './rarityColors.ts';

const NO_REWARD = 'none';
const CRAFT_RARITIES = [0, 1, 2, 3];

function rewardKey(reward: LookReward | null): string {
  return reward ? `${reward.kind}:${reward.id}` : NO_REWARD;
}

function rewardOf(key: string): LookReward | null {
  const [kind, ...rest] = key.split(':');
  const id = rest.join(':');
  return (kind === 'monster' || kind === 'place') && id ? { kind, id } : null;
}

export function openLookEditor(root: HTMLElement, store: Store, id?: string): void {
  const state = store.getState();
  const existing = id === undefined ? undefined : state.looks[id];
  let draft: LookDraft = existing ?? {
    name: '',
    kind: 'icon',
    style: specialStyles('icon')[0] ?? '',
    reward: null,
  };
  const panel = openPanel(
    root,
    text(existing ? 'look_editor_edit' : 'look_editor_new'),
    () => store.dispatch({ type: 'saveLook', look: draft, id }),
    id === undefined
      ? undefined
      : {
          copies: Object.values(state.characters).filter((each) => each.owned?.includes(id)).length,
          onDelete: () => store.dispatch({ type: 'deleteLook', id }),
        },
  );
  const styles = element('div', 'look-panel__grid');
  const refresh = () => {
    panel.refresh(lookPreview({ ...draft, id: id ?? '' }), lookProblems(store.getState(), draft));
    styles.replaceChildren(
      ...specialStyles(draft.kind).map((style) => {
        const choice = button('look-panel__choice', styleLabel(draft.kind, style), () => {
          draft = { ...draft, style };
          refresh();
        });
        choice.innerHTML = lookPreview({ ...draft, style, id: '' });
        choice.setAttribute('aria-pressed', String(draft.style === style));
        return choice;
      }),
    );
  };
  const name = textInput(draft.name, LONGEST_NAME, (value) => {
    draft = { ...draft, name: value };
    refresh();
  });
  name.setAttribute('aria-label', text('field_name'));
  const kinds = choices<LookKind>(
    LOOK_KINDS.map((kind) => ({
      value: kind,
      label: text(`look_kind_${kind}`),
      content: text(`look_kind_${kind}`),
    })),
    draft.kind,
    (kind) => {
      draft = { ...draft, kind, style: specialStyles(kind)[0] ?? '' };
      refresh();
    },
  );
  const reward = selectList(
    text('look_editor_reward'),
    [
      { value: NO_REWARD, label: text('look_editor_for_sale') },
      ...Object.values(state.monsters)
        .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
        .map((monster) => ({
          value: `monster:${monster.id}`,
          label: text('look_reward_monster', { name: monster.name }),
        })),
      ...Object.values(state.places)
        .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
        .map((place) => ({
          value: `place:${place.id}`,
          label: text('look_reward_place', { name: place.name }),
        })),
    ],
    rewardKey(draft.reward),
    (value) => {
      draft = { ...draft, reward: rewardOf(value) };
      refresh();
    },
  );
  const craft = selectList(
    text('look_editor_craft'),
    [
      { value: NO_REWARD, label: text('look_editor_craft_none') },
      ...CRAFT_RARITIES.map((rarity) => ({
        value: String(rarity),
        label: rarityLabel(text(`look_kind_${draft.kind}` as TextKey), rarity),
      })),
    ],
    draft.craft === undefined ? NO_REWARD : String(draft.craft),
    (value) => {
      const { craft: _, ...rest } = draft;
      draft = value === NO_REWARD ? rest : { ...rest, craft: Number(value) };
      refresh();
    },
  );
  panel.body.append(
    field(text('field_name'), name),
    field(text('look_editor_kind'), kinds),
    field(text('look_editor_style'), styles),
    field(text('look_editor_reward'), reward, text('look_editor_reward_hint')),
    field(text('look_editor_craft'), craft, text('look_editor_craft_hint')),
  );
  refresh();
  name.focus();
}
