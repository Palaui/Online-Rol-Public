import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import { personOn } from '../core/map/people.ts';
import type { Scene } from '../core/scenes/scenes.ts';
import type { GameState } from '../core/state/gameState.ts';
import { reduce } from '../core/state/reduce.ts';
import type { Store } from '../core/state/store.ts';
import { button } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { field } from './formControls.ts';
import { pickList } from './pickList.ts';

export function scenesOn(state: GameState, map: string): Scene[] {
  return Object.values(state.scenes)
    .filter((scene) => scene.stage?.map === map)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function previewStore(brush: Brush): Store | null {
  const shown = brush.get().scenePreview;
  if (!shown) {
    return null;
  }
  return {
    getState: () => brush.get().scenePreview ?? shown,
    dispatch(action) {
      const now = brush.get().scenePreview;
      if (!now) {
        return;
      }
      const next = reduce(now, action);
      brush.set({ scenePreview: next.sceneRun ? next : null });
    },
    subscribe: (listener) => brush.subscribe(() => listener(brush.get().scenePreview ?? shown)),
  };
}

export function startScenePreview(brush: Brush, state: GameState, scene: string): void {
  const copy = reduce(
    { ...state, profile: 'master', sceneRun: null },
    { type: 'startScene', scene },
  );
  brush.set({ scenePreview: copy.sceneRun ? copy : null });
}

function sceneName(scene: Scene): string {
  const first = scene.steps.find((step) => step.id === scene.start)?.text ?? scene.id;
  return first.length > 90 ? `${first.slice(0, 87)}…` : first;
}

export function sceneWhen(state: GameState, scene: Scene): string {
  const cue = scene.cue;
  if (scene.opening) {
    return text('scene_when_opening');
  }
  if (scene.after) {
    return text('scene_when_after', { quest: state.quests[scene.after]?.name ?? scene.after });
  }
  switch (cue?.kind) {
    case 'seen':
      return text('quest_step_seen');
    case 'talk':
      return text('quest_step_talk', {
        name: personOn(state, cue.map, cue.person)?.name ?? cue.person,
        map: state.maps[cue.map]?.name ?? cue.map,
      });
    case 'won':
      return text('quest_step_won', { map: state.maps[cue.map]?.name ?? cue.map });
    case 'beaten':
      return text('quest_step_beaten', {
        name: state.monsters[cue.template]?.name ?? cue.template,
      });
    case 'reach':
      return text('quest_step_reach', { name: state.places[cue.place]?.name ?? cue.place });
    default:
      return text('quest_step_reach', { name: state.places[scene.place]?.name ?? scene.place });
  }
}

export function sceneSize(scene: Scene): string {
  const speakers = [
    ...new Set(scene.steps.flatMap((step) => (step.speaker ? [step.speaker.split(',')[0]] : []))),
  ];
  return speakers.length > 0
    ? text('scene_viewer_size_voices', { steps: scene.steps.length, voices: speakers.join(', ') })
    : text('scene_viewer_size', { steps: scene.steps.length });
}

export function sceneViewerButton(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  map: string,
): HTMLButtonElement | null {
  const state = store.getState();
  const scenes = scenesOn(state, map);
  if (store.seat?.role === 'player' || state.profile !== 'master') {
    return null;
  }
  const play = button('round-button catalogue__edit', text('scene_viewer_title'), () => {
    let chosen = scenes[0]?.id ?? '';
    const panel = openPanel(
      root,
      text('scene_viewer_title'),
      () => startScenePreview(brush, store.getState(), chosen),
      undefined,
      text('scene_viewer_play'),
    );
    panel.body.append(
      field(
        text('scene_viewer_scene'),
        pickList(
          text('scene_viewer_scene'),
          scenes.map((scene) => ({
            value: scene.id,
            title: sceneName(scene),
            details: [sceneWhen(state, scene), sceneSize(scene)],
          })),
          chosen,
          (value) => {
            chosen = value;
          },
        ),
        text('scene_viewer_hint'),
      ),
    );
  });
  play.textContent = '🎬';
  play.disabled = scenes.length === 0;
  return play;
}
