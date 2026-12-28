import { scenarioFoes, scenarioName, scenariosOn } from '../content/fightScenarios.ts';
import { gearFor } from '../content/referenceParty.ts';
import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import type { CampaignLobby } from '../core/online/lobby.ts';
import {
  GEAR_CHOICES,
  type GearChoice,
  isSimulation,
  type SimulationResult,
} from '../core/online/simulation.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { choices, field } from './formControls.ts';
import { goToMapView } from './navigation.ts';
import { pickList } from './pickList.ts';

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function simulationSummary(result: SimulationResult): string {
  return text(result.won ? 'simulation_won' : 'simulation_lost', {
    rounds: result.rounds,
    lost: percent(result.healthLost),
    fallen: result.fallen,
    size: result.partySize,
    gear: text(`gear_${result.gear}` as Parameters<typeof text>[0]),
  });
}

function openSimulator(root: HTMLElement, lobby: CampaignLobby, state: GameState, map: string) {
  const fights = scenariosOn(map);
  let fight = fights[0]?.id ?? '';
  let choice: GearChoice = 'expected';
  const panel = openPanel(
    root,
    text('simulator_title'),
    () => lobby.simulate(fight, choice),
    undefined,
    text('simulator_start'),
  );
  const gears = element('div', '');
  const drawGears = () => {
    const expected = fights.find((each) => each.id === fight)?.gear ?? 'start';
    gears.replaceChildren(
      choices(
        GEAR_CHOICES.map((each) => {
          const label = `${text(`gear_choice_${each}`)} · ${text(`gear_${gearFor(expected, each)}`)}`;
          return { value: each, label, content: label };
        }),
        choice,
        (value) => {
          choice = value;
        },
      ),
    );
  };
  panel.body.append(
    field(
      text('simulator_fight'),
      pickList(
        text('simulator_fight'),
        fights.map((each) => ({
          value: each.id,
          title: scenarioName(state, each),
          details: [
            scenarioFoes(state, each),
            text('simulator_expected', { gear: text(`gear_${each.gear}`) }),
          ],
        })),
        fight,
        (value) => {
          fight = value;
          drawGears();
        },
      ),
    ),
    field(text('simulator_gear'), gears, text('simulator_hint')),
  );
  drawGears();
  panel.say('⚔', []);
}

export function simulateButton(
  root: HTMLElement,
  store: Store,
  map: string,
): HTMLButtonElement | null {
  const { lobby, seat } = store;
  if (seat?.role === 'player' || store.getState().profile !== 'master') {
    return null;
  }
  const simulate = button('round-button catalogue__edit', text('simulator_title'), () => {
    if (lobby) {
      openSimulator(root, lobby, store.getState(), map);
    }
  });
  simulate.textContent = '⚔';
  simulate.disabled = !lobby || seat?.role !== 'master' || scenariosOn(map).length === 0;
  return simulate;
}

export function watchSimulations(root: HTMLElement, store: Store, brush: Brush): void {
  const { lobby } = store;
  if (!lobby) {
    return;
  }
  const bar = element('div', 'simulation-bar');
  bar.hidden = true;
  root.append(bar);
  let shownFor: string | null = null;
  let seen = lobby.lastSimulation();
  const refresh = () => {
    const current = lobby.current();
    const inside = current && isSimulation(current.id) ? current : null;
    if ((inside?.id ?? null) !== shownFor) {
      shownFor = inside?.id ?? null;
      bar.hidden = inside === null;
      bar.replaceChildren(
        ...(inside
          ? [
              element('strong', 'simulation-bar__name', [`🧪 ${inside.name}`]),
              textButton('text-button', text('simulation_leave'), () => lobby.leaveSimulation()),
            ]
          : []),
      );
      if (inside) {
        goToMapView(store, brush, 'local');
      }
    }
    const result = lobby.lastSimulation();
    if (result && result !== seen) {
      seen = result;
      const panel = openPanel(root, result.name, () => {}, undefined, text('simulation_ok'));
      panel.body.append(element('p', '', [simulationSummary(result)]));
      panel.say(result.won ? '🏆' : '💀', []);
    }
  };
  store.subscribe(refresh);
  refresh();
}
