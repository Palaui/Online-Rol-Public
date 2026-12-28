import { type TextKey, text } from '../content/text/texts.ts';
import {
  type Creation,
  charactersToBuild,
  isStartComplete,
  type StartChoice,
  startChoiceOf,
} from '../core/character/creation.ts';
import { buildChoice, isFragile, LIFE_GEM, START_ROLES } from '../core/character/startBuilds.ts';
import { characterStats } from '../core/character/stats.ts';
import type { Stat } from '../core/gems/gems.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { tokenButton } from './lookPanel.ts';
import { pieceFacts, pieceIconBox } from './pieceCard.ts';
import { bonusLines, describePiece, skillSummary, statLabel } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

const SHOWN_STATS: readonly Stat[] = [
  'health',
  'movement',
  'armourClass',
  'armourClassReduction',
  'damage',
];

function choose(store: Store, character: string, choice: StartChoice) {
  store.dispatch({ type: 'chooseStart', character, ...choice });
}

function gemName(state: GameState, gem: string): string {
  return state.gems[gem]?.name ?? gem;
}

function slotsRow(store: Store, state: GameState, character: Character, choice: StartChoice) {
  return element(
    'div',
    'creation__slots',
    choice.passives.map((gem, index) => {
      if (gem === null) {
        const empty = element('div', 'creation__slot creation__slot--empty', [
          text('creation_slot_empty'),
        ]);
        return empty;
      }
      const view = describePiece(state, { kind: 'gem', gem });
      const slot = button(
        'creation__slot',
        text('creation_clear', { name: gemName(state, gem) }),
        () =>
          choose(store, character.id, {
            ...choice,
            passives: choice.passives.map((each, at) => (at === index ? null : each)),
          }),
      );
      slot.append(
        ...(view ? [pieceIconBox(view)] : []),
        element('span', 'creation__slot-name', [gemName(state, gem)]),
      );
      return slot;
    }),
  );
}

function gemList(
  store: Store,
  state: GameState,
  creation: Creation,
  character: Character,
  choice: StartChoice,
) {
  const free = choice.passives.indexOf(null);
  return element(
    'div',
    'creation__gems',
    creation.gems.flatMap((gem) => {
      const view = describePiece(state, { kind: 'gem', gem });
      const bonus = state.gems[gem]?.bonus;
      if (!view || !bonus) {
        return [];
      }
      const entry = button('catalogue__entry creation__pick creation__gem', view.name, () =>
        choose(store, character.id, {
          ...choice,
          passives: choice.passives.map((each, at) => (at === free ? gem : each)),
        }),
      );
      entry.disabled = free < 0;
      entry.append(
        pieceIconBox(view),
        element('span', 'hand__body', [
          element('strong', '', [view.name]),
          element('small', '', [bonusLines(bonus).join(' · ')]),
        ]),
      );
      return [entry];
    }),
  );
}

function weaponList(
  store: Store,
  state: GameState,
  creation: Creation,
  character: Character,
  choice: StartChoice,
) {
  return element(
    'div',
    'catalogue__list',
    creation.weapons.flatMap((weapon, index) => {
      const piece = newPieceFor(state, { kind: 'weapon', ...weapon });
      const view = piece && describePiece(state, piece);
      if (!view) {
        return [];
      }
      const entry = button('catalogue__entry creation__pick', view.name, () =>
        choose(store, character.id, { ...choice, weapon: index }),
      );
      entry.setAttribute('aria-pressed', String(choice.weapon === index));
      const name = element('strong', '', [view.name]);
      name.style.color = rarityColor(view.rarity);
      const skills = weapon.gems.flatMap((id) => {
        const gem = state.gems[id];
        return gem ? [element('small', '', [`${gem.name}: ${skillSummary(gem)}`])] : [];
      });
      entry.append(
        pieceIconBox(view),
        element('span', 'hand__body', [name, ...pieceFacts(view), ...skills]),
      );
      return [entry];
    }),
  );
}

function statChips(state: GameState, character: Character) {
  const stats = characterStats(state, character);
  return element(
    'div',
    'hand__chips',
    SHOWN_STATS.map((stat) => element('span', 'chip', [`${statLabel(stat)} ${stats[stat].value}`])),
  );
}

function buildsRow(store: Store, creation: Creation, character: Character, choice: StartChoice) {
  return element(
    'div',
    'creation__who',
    START_ROLES.flatMap((role) => {
      const build = buildChoice(creation, character, role);
      if (!build) {
        return [];
      }
      const pick = textButton('profile__option', text(`creation_build_${role}` as TextKey), () =>
        choose(store, character.id, build),
      );
      const same =
        build.weapon === choice.weapon &&
        build.passives.every((gem, index) => choice.passives[index] === gem);
      pick.setAttribute('aria-pressed', String(same));
      return [pick];
    }),
  );
}

function fragileNote(state: GameState, character: Character): HTMLElement[] {
  return isFragile(state, character)
    ? [
        element('p', 'field__hint', [
          text('creation_fragile', {
            health: characterStats(state, character).health.value,
            gem: gemName(state, LIFE_GEM),
          }),
        ]),
      ]
    : [];
}

function whoTabs(characters: readonly Character[], chosen: string, pick: (id: string) => void) {
  return element(
    'div',
    'creation__who',
    characters.map((character) => {
      const tab = textButton('profile__option', character.name, () => pick(character.id));
      tab.setAttribute('aria-pressed', String(character.id === chosen));
      return tab;
    }),
  );
}

function doneButton(store: Store, character: Character, choice: StartChoice) {
  const done = textButton('text-button text-button--primary', text('creation_done'), () =>
    store.dispatch({ type: 'finishCreation', character: character.id }),
  );
  done.disabled = !isStartComplete(choice);
  return element('footer', 'creation__footer', [
    ...(done.disabled ? [element('p', 'field__hint', [text('creation_missing')])] : []),
    done,
  ]);
}

function mayBeMaster(store: Store, state: GameState): boolean {
  return store.seat ? store.seat.role === 'master' : state.playMode !== 'videogame';
}

function leaveButtons(store: Store, state: GameState, later: () => void): HTMLElement[] {
  if (state.profile === 'player' && mayBeMaster(store, state)) {
    return [
      textButton('text-button', text('creation_back_to_master'), () =>
        store.dispatch({ type: 'setProfile', profile: 'master' }),
      ),
    ];
  }
  return state.profile === 'master'
    ? [textButton('text-button', text('creation_later'), later)]
    : [];
}

export function watchCreation(root: HTMLElement, store: Store): void {
  let overlay: HTMLElement | null = null;
  let chosen: string | null = null;
  let putOff = '';
  let putOffFor: readonly Character[] = [];
  const render = () => {
    const state = store.getState();
    const { creation } = state;
    const seat = store.seat;
    const building = creation ? charactersToBuild(state, seat) : [];
    const waiting = `${state.profile}:${building.map((each) => each.id).join(',')}`;
    const stillPutOff =
      waiting === putOff && building.every((character, index) => character === putOffFor[index]);
    if (!creation || building.length === 0 || stillPutOff) {
      overlay?.remove();
      overlay = null;
      return;
    }
    const ids = building.map((character) => character.id);
    if (chosen === null || !ids.includes(chosen)) {
      chosen = ids[0] ?? null;
    }
    const character = chosen === null ? undefined : state.characters[chosen];
    if (!character) {
      overlay?.remove();
      overlay = null;
      return;
    }
    const choice = startChoiceOf(creation, character);
    const filled = choice.passives.filter((gem) => gem !== null).length;
    const scrolled = overlay?.querySelector('.catalogue__panel')?.scrollTop ?? 0;
    const panel = element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [
        element('h2', '', [text('creation_title')]),
        ...leaveButtons(store, state, () => {
          putOff = waiting;
          putOffFor = building;
          render();
        }),
      ]),
      element('p', 'field__hint', [text('creation_hint')]),
      ...(building.length > 1
        ? [
            whoTabs(building, character.id, (id) => {
              chosen = id;
              if (state.selected !== id) {
                store.dispatch({ type: 'selectCharacter', id });
              }
              render();
            }),
          ]
        : []),
      element('div', 'creation__look', [
        tokenButton(store, root, { kind: 'character', id: character.id }),
        element('span', 'field__hint', [text('look_creation_hint')]),
      ]),
      element('h3', '', [text('creation_builds')]),
      buildsRow(store, creation, character, choice),
      element('h3', '', [text('creation_slots', { filled, total: choice.passives.length })]),
      slotsRow(store, state, character, choice),
      statChips(state, character),
      ...fragileNote(state, character),
      element('h3', '', [text('creation_gems')]),
      gemList(store, state, creation, character, choice),
      element('h3', '', [text('creation_weapon')]),
      weaponList(store, state, creation, character, choice),
      doneButton(store, character, choice),
    ]);
    const next = element('div', 'catalogue creation', [panel]);
    if (overlay) {
      overlay.replaceWith(next);
    } else {
      root.append(next);
    }
    overlay = next;
    panel.scrollTop = scrolled;
  };
  store.subscribe(render);
  render();
}
