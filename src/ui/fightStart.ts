import { type TextKey, text } from '../content/text/texts.ts';
import {
  type Difficulty,
  type Outcome,
  type Rating,
  SIMULATED_FIGHTS,
  simulateFight,
  summarize,
} from '../core/fight/difficulty.ts';
import { plainWords } from '../core/gems/pieceFilter.ts';
import type { MonsterGroup } from '../core/state/fightOpening.ts';
import { MOST_FOE_COPIES } from '../core/state/fightOpening.ts';
import type { Store } from '../core/state/store.ts';
import { element, escapedHtml } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { field, stepper, toggles } from './formControls.ts';
import { tokenOf } from './lookPanel.ts';

const ESTIMATE_DELAY_MILLISECONDS = 60;
const STEP_MILLISECONDS = 12;
const PERCENT = 100;

const RATING_KEYS: Readonly<Record<Rating, TextKey>> = {
  easy: 'difficulty_easy',
  normal: 'difficulty_normal',
  hard: 'difficulty_hard',
  deadly: 'difficulty_deadly',
};

function percent(share: number): number {
  return Math.round(share * PERCENT);
}

function showDifficulty(box: HTMLElement, difficulty: Difficulty | null): void {
  if (!difficulty) {
    box.replaceChildren();
    return;
  }
  box.className = `difficulty difficulty--${difficulty.rating}`;
  box.replaceChildren(
    element('strong', 'difficulty__rating', [
      `${text('difficulty_title')}: ${text(RATING_KEYS[difficulty.rating])}`,
    ]),
    element('span', 'difficulty__summary', [
      text('difficulty_summary', {
        wins: percent(difficulty.winRate),
        rounds: difficulty.rounds.toFixed(1),
        health: percent(difficulty.healthLost),
        fallen: difficulty.fallen.toFixed(1),
        falls: percent(difficulty.fallChance),
        party: difficulty.partySize,
      }),
    ]),
  );
}

export function openFightStart(root: HTMLElement, store: Store, map: string): void {
  const state = store.getState();
  const placed = (state.maps[map]?.foes ?? []).filter((foe) => foe.template in state.monsters);
  let party = Object.keys(state.characters);
  const counts: Record<string, number> = {};
  const monsters = (): MonsterGroup[] =>
    Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(([template, count]) => ({ template, count }));
  const panel = openPanel(
    root,
    text('fight_start_title'),
    () => store.dispatch({ type: 'startFight', map, characters: party, monsters: monsters() }),
    undefined,
    text('fight_start_go'),
  );
  const difficulty = element('div', 'difficulty');
  const chosen = element('p', 'fight-start__chosen');
  const familyOf = (template: string) => {
    const family = state.monsters[template]?.family;
    return (family && state.monsterFamilies[family]?.name) || text('fight_monsters_other');
  };
  const sorted = Object.values(state.monsters).sort(
    (a, b) =>
      familyOf(a.id).localeCompare(familyOf(b.id), 'ca') ||
      a.rarity - b.rarity ||
      a.name.localeCompare(b.name, 'ca'),
  );
  const rows = sorted.map((monster) => {
    const row = stepper(monster.name, 0, 0, MOST_FOE_COPIES, (count) => {
      counts[monster.id] = count;
      row.classList.toggle('stepper--chosen', count > 0);
      refresh();
    });
    const face = element('span', 'fight-start__face');
    face.innerHTML = tokenOf(state, { kind: 'monster', id: monster.id });
    row.querySelector('.stepper__label')?.prepend(face);
    return { monster, row };
  });
  const groups = [...new Set(sorted.map((monster) => familyOf(monster.id)))].map((family) =>
    element('div', 'fight-start__family', [
      element('h4', 'fight-start__family-name', [family]),
      ...rows.filter(({ monster }) => familyOf(monster.id) === family).map(({ row }) => row),
    ]),
  );
  const search = element('input', 'input');
  search.type = 'search';
  search.placeholder = text('fight_monsters_search');
  search.setAttribute('aria-label', text('fight_monsters_search'));
  search.addEventListener('input', () => {
    const wanted = plainWords(search.value);
    for (const { monster, row } of rows) {
      row.hidden = wanted !== '' && !plainWords(monster.name).includes(wanted);
    }
    for (const group of groups) {
      group.hidden = [...group.querySelectorAll<HTMLElement>('.stepper')].every(
        (row) => row.hidden,
      );
    }
  });
  const showChosen = () => {
    const picked = monsters()
      .map((group) => {
        const name = state.monsters[group.template]?.name ?? '';
        return group.count > 1 ? `${name} ×${group.count}` : name;
      })
      .join(', ');
    chosen.textContent = picked ? text('fight_monsters_chosen', { list: picked }) : '';
  };
  let pending: number | undefined;
  const refresh = () => {
    showChosen();
    const ready = party.length > 0 && (monsters().length > 0 || placed.length > 0);
    panel.say('', ready ? [] : [text('fight_need_someone')]);
    window.clearTimeout(pending);
    if (!ready) {
      showDifficulty(difficulty, null);
      return;
    }
    difficulty.className = 'difficulty';
    difficulty.textContent = text('difficulty_thinking', { value: 0 });
    const setup = { map, characters: party, monsters: monsters() };
    const outcomes: Outcome[] = [];
    const step = () => {
      if (!difficulty.isConnected) {
        return;
      }
      const until = performance.now() + STEP_MILLISECONDS;
      while (outcomes.length < SIMULATED_FIGHTS && performance.now() < until) {
        const outcome = simulateFight(store.getState(), setup, Math.random);
        if (!outcome) {
          showDifficulty(difficulty, null);
          return;
        }
        outcomes.push(outcome);
      }
      if (outcomes.length < SIMULATED_FIGHTS) {
        difficulty.textContent = text('difficulty_thinking', {
          value: percent(outcomes.length / SIMULATED_FIGHTS),
        });
        pending = window.setTimeout(step, 0);
        return;
      }
      showDifficulty(difficulty, summarize(outcomes));
    };
    pending = window.setTimeout(step, ESTIMATE_DELAY_MILLISECONDS);
  };
  panel.body.append(
    field(
      text('fight_party'),
      toggles(
        Object.values(state.characters).map((character) => ({
          value: character.id,
          label: character.name,
          content: escapedHtml(character.name),
        })),
        party,
        (chosen) => {
          party = chosen;
          refresh();
        },
      ),
    ),
    ...(placed.length > 0
      ? [
          element('p', 'field__hint', [
            text('fight_placed_foes', {
              foes: [...new Set(placed.map((foe) => foe.template))]
                .map((template) => {
                  const count = placed.filter((foe) => foe.template === template).length;
                  const name = state.monsters[template]?.name ?? '';
                  return count > 1 ? `${name} ×${count}` : name;
                })
                .join(', '),
            }),
          ]),
        ]
      : []),
    field(
      text('fight_monsters'),
      element('div', 'fight-start__monsters', [search, chosen, element('div', 'steppers', groups)]),
    ),
    difficulty,
  );
  refresh();
}
