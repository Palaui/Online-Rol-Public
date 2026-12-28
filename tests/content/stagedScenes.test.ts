import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { type Scene, sceneFits } from '../../src/core/scenes/scenes.ts';

const state = { ...sampleCampaign(), scenes: {} };
const staged = Object.values(sampleCampaign().scenes).filter((scene) => scene.stage);

function others(scene: Scene) {
  return {
    ...state,
    scenes: Object.fromEntries(
      Object.values(sampleCampaign().scenes)
        .filter((each) => each.id !== scene.id)
        .map((each) => [each.id, each]),
    ),
  };
}

describe('the staged scenes of the world (answers 917 A to 919 A)', () => {
  it('are there', () => {
    expect(staged.map((scene) => scene.id)).toEqual(
      expect.arrayContaining([
        'scene_estanyol_arrival',
        'scene_estanyol_edict',
        'scene_estanyol_guild_board',
        'scene_estanyol_jeweller',
        'scene_estanyol_rumour',
        'scene_goat_meadow_charge',
        'scene_hermitage_mural',
        'scene_black_spring_well',
        'scene_black_spring_rest',
        'scene_old_mine_entrance',
        'scene_old_mine_engolidor',
        'scene_riudarenes_council',
        'scene_weavers_door',
      ]),
    );
  });

  it.each(staged.map((scene) => [scene.id, scene] as const))('%s fits', (_, scene) => {
    expect(sceneFits(others(scene), scene)).toBe(true);
  });
});

describe('voice apart from narration (answer 925 A)', () => {
  it('never quotes a line inside a step: speakers speak, the narrator narrates', () => {
    const steps = Object.values(sampleCampaign().scenes).flatMap((scene) => scene.steps);
    expect(steps.filter((step) => /[«»]|^—/.test(step.text)).map((step) => step.id)).toEqual([]);
  });

  it('gives the three leaders their group’s plate', () => {
    const council = sampleCampaign().scenes.scene_riudarenes_council;
    expect(council?.faces?.['Oriol, l’agent de l’Ordre']?.group).toBe('order');
    expect(council?.faces?.['Fra Simó']?.group).toBe('balance');
    expect(council?.faces?.['Ferran, cap de la guàrdia']?.group).toBe('rupture');
  });
});
