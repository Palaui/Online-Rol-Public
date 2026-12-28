import { text } from '../content/text/texts.ts';
import {
  HIGHEST_LEVEL,
  LARGEST_MOUNT_BANK,
  MOUNT_ICONS,
  MOUNT_STRENGTHS,
  type Mount,
  type MountDraft,
  mountFits,
} from '../core/mounts/mounts.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { PATH_GROUNDS } from '../core/world/pathGround.ts';
import type { EntryContent, EntryContext } from './bookEntries.ts';
import { button, element } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { choices, field, stepper, textInput, toggles } from './formControls.ts';
import { mountIcon, mountIconHtml, mountSummary, speedText } from './mountView.ts';

const LONGEST_MOUNT_NAME = 30;
const LONGEST_MOUNT_ABOUT = 300;
const SPEED_STEP = 0.05;
const SLOWEST_STEPS = 20;
const FASTEST_STEPS = 80;
const HIGHEST_PRICE = 999;

const speedOf = (steps: number) => Math.round(steps * SPEED_STEP * 100) / 100;

export function visibleMounts(state: GameState): Mount[] {
  return Object.values(state.mounts)
    .filter((mount) => state.profile === 'master' || mount.id in state.stable.owned)
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'ca'));
}

function tierOf(state: GameState, mount: Mount): number {
  return state.stable.owned[mount.id]?.tier ?? 0;
}

export function mountRow(state: GameState, mount: Mount, onOpen: () => void): HTMLElement {
  const row = button('catalogue__entry', mount.name, onOpen);
  row.append(
    element('span', 'catalogue__icon', [mountIcon(mount.icon)]),
    element('span', 'catalogue__text', [
      element('strong', '', [mount.name]),
      element('small', '', [
        [
          text('mount_level', { level: mount.level }),
          mountSummary(mount, tierOf(state, mount)),
        ].join(' · '),
      ]),
    ]),
  );
  return row;
}

export function mountEntry(context: EntryContext, id: string): EntryContent {
  const { root, store, state, isMaster } = context;
  const mount = state.mounts[id];
  if (!mount) {
    return { title: '?', badge: '', actions: () => [], render: () => [] };
  }
  const owned = state.stable.owned[id];
  return {
    title: mount.name,
    badge: `<span class="book__icon">${mountIconHtml(mount.icon)}</span>`,
    actions: () => {
      if (!isMaster) {
        return [];
      }
      const change = button(
        'round-button catalogue__edit',
        text('edit', { name: mount.name }),
        () => openMountEditor(root, store, id),
      );
      change.textContent = '✎';
      return [change];
    },
    render: () => [
      element('p', 'book__kind', [text('mount_level', { level: mount.level })]),
      element('p', '', [mount.description]),
      element('ul', 'book__facts', [
        element('li', '', [mountSummary(mount, owned?.tier ?? 0)]),
        element('li', '', [
          owned
            ? text(state.stable.riding === id ? 'mount_riding' : 'mount_owned', {
                tier: owned.tier,
              })
            : text('mount_not_owned', { price: mount.price }),
        ]),
      ]),
    ],
  };
}

export function openMountEditor(root: HTMLElement, store: Store, id?: string): void {
  const existing = id === undefined ? undefined : store.getState().mounts[id];
  let draft: MountDraft = existing ?? {
    name: '',
    description: '',
    icon: 'horse',
    level: 1,
    speed: 1,
    bank: 0,
    grounds: ['road'],
    strength: 'speed',
    price: 1,
  };
  const panel = openPanel(root, text(existing ? 'mount_editor_edit' : 'mount_editor_new'), () =>
    store.dispatch({ type: 'saveMount', mount: draft, ...(id ? { id } : {}) }),
  );
  const refresh = () =>
    panel.say(
      mountIconHtml(draft.icon),
      mountFits({ ...draft, id: id ?? 'draft' }) ? [] : [text('mount_editor_problem')],
    );
  const change = (next: Partial<MountDraft>) => {
    draft = { ...draft, ...next };
    refresh();
  };
  panel.body.append(
    field(
      text('mount_name'),
      textInput(draft.name, LONGEST_MOUNT_NAME, (name) => change({ name })),
    ),
    field(
      text('mount_about'),
      textInput(
        draft.description,
        LONGEST_MOUNT_ABOUT,
        (description) => change({ description }),
        true,
      ),
    ),
    field(
      text('mount_icon'),
      choices(
        MOUNT_ICONS.map((icon) => ({
          value: icon,
          label: icon,
          content: `<span class="mount-icon">${mountIconHtml(icon)}</span>`,
        })),
        draft.icon,
        (icon) => change({ icon }),
      ),
    ),
    stepper(text('mount_level_label'), draft.level, 1, HIGHEST_LEVEL, (level) => change({ level })),
    stepper(
      text('mount_speed_label'),
      Math.round(draft.speed / SPEED_STEP),
      SLOWEST_STEPS,
      FASTEST_STEPS,
      (steps) => change({ speed: speedOf(steps) }),
      (steps) => speedText(speedOf(steps)),
    ),
    stepper(text('mount_bank_label'), draft.bank, 0, LARGEST_MOUNT_BANK, (bank) =>
      change({ bank }),
    ),
    field(
      text('mount_grounds'),
      toggles(
        PATH_GROUNDS.map((ground) => ({
          value: ground,
          label: text(`mount_ground_${ground}`),
          content: text(`mount_ground_${ground}`),
        })),
        draft.grounds,
        (grounds) => change({ grounds }),
      ),
    ),
    field(
      text('mount_strength'),
      choices(
        MOUNT_STRENGTHS.map((strength) => ({
          value: strength,
          label: text(`mount_strength_${strength}`),
          content: text(`mount_strength_${strength}`),
        })),
        draft.strength,
        (strength) => change({ strength }),
      ),
    ),
    stepper(text('mount_price'), draft.price, 0, HIGHEST_PRICE, (price) => change({ price })),
  );
  refresh();
}
