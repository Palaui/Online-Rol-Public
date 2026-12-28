import { describe, expect, it } from 'vitest';
import { createBrush } from '../../src/core/map/brush.ts';
import type { Scene } from '../../src/core/scenes/scenes.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import {
  previewStore,
  sceneSize,
  scenesOn,
  sceneWhen,
  startScenePreview,
} from '../../src/ui/scenePreview.ts';
import { startedCampaign } from '../content/startingParty.ts';

const shown: Scene = {
  id: 'scene_test_preview',
  place: 'place_old_bridge',
  start: 'one',
  repeatable: false,
  vendors: [],
  stage: { map: 'map_riudarenes_market', cast: [] },
  steps: [
    {
      id: 'one',
      text: 'En Gener mira l’estany.',
      next: 'two',
      effects: [{ kind: 'quest', quest: 'quest_letter' }],
      beats: [{ kind: 'gesture', who: 'person_mayor', gesture: 'question' }],
    },
    { id: 'two', text: 'I calla.', next: null },
  ],
};

describe('the master’s scene viewer', () => {
  it('lists a map’s staged scenes and plays one on a copy, leaving the campaign as it was', () => {
    const campaign = reduce(
      { ...startedCampaign(), profile: 'master' },
      { type: 'saveScene', scene: shown },
    );
    expect(scenesOn(campaign, 'map_riudarenes_market').map((scene) => scene.id)).toContain(
      'scene_test_preview',
    );
    expect(scenesOn(campaign, 'map_reed_beds')).toEqual([]);
    const brush = createBrush();
    startScenePreview(brush, campaign, shown.id);
    const preview = previewStore(brush);
    expect(preview?.getState().sceneRun?.step).toBe('one');
    expect(preview?.getState().questLog.quest_letter).toBe('active');
    expect(campaign.sceneRun).toBeNull();
    expect(campaign.questLog.quest_letter).toBeUndefined();
    preview?.dispatch({ type: 'sceneNext' });
    expect(previewStore(brush)?.getState().sceneRun?.step).toBe('two');
    previewStore(brush)?.dispatch({ type: 'sceneNext' });
    expect(brush.get().scenePreview).toBeNull();
  });
});

describe('the scene viewer’s list tells about each scene', () => {
  it('says when a scene plays and who speaks in it', () => {
    const campaign = startedCampaign();
    const council = campaign.scenes.scene_riudarenes_council;
    const arrival = campaign.scenes.scene_estanyol_arrival;
    const rumour = campaign.scenes.scene_estanyol_rumour;
    if (!council || !arrival || !rumour) {
      throw new Error('no scenes');
    }
    expect(sceneWhen(campaign, arrival)).toBe('En començar la campanya');
    expect(sceneWhen(campaign, council)).toMatch(/^En lliurar: /);
    expect(sceneWhen(campaign, rumour)).toMatch(/^En parlar amb /);
    expect(sceneSize(council)).toMatch(/^62 passos · .*Oriol.*Fra Simó/);
  });
});
