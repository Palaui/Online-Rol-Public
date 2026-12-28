import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { withWeavers } from '../../src/content/weaversRename.ts';
import type { GameState } from '../../src/core/state/gameState.ts';

const BEETLE = 'monster_crystal_beetle';
const VEIN = 'map_blue_vein';

function older(): GameState {
  const state = sampleCampaign();
  const beetle = state.monsters[BEETLE];
  const guardian = state.monsters.monster_quartz_guardian;
  const vein = state.maps[VEIN];
  if (!beetle || !guardian || !vein) {
    throw new Error('missing content');
  }
  return {
    ...state,
    monsters: {
      ...state.monsters,
      [BEETLE]: { ...beetle, name: 'Escarabat de cristall' },
      monster_quartz_guardian: { ...guardian, name: 'El meu guardià' },
    },
    maps: {
      ...state.maps,
      [VEIN]: {
        ...vein,
        secrets: vein.secrets
          .filter((secret) => secret.id !== 'secret_weavers_door')
          .map((secret) =>
            secret.id === 'secret_1'
              ? {
                  ...secret,
                  text: 'Gravat a la llinda, amb lletres molt velles: «Porta dels vells. Qui baixi, que baixi amb pedres bones i amb companys de confiança.»',
                }
              : secret,
          ),
      },
    },
  };
}

describe('the Vena Blava’s machines of the Weavers (Content 2.0)', () => {
  it('names the Vena’s foes after weaving tools and shows the Weavers’ door at its entrance', () => {
    const state = sampleCampaign();
    expect(state.monsters[BEETLE]?.name).toBe('Llançadora');
    expect(state.monsters.monster_quartz_guardian?.name).toBe('Fus');
    expect(state.monsterFamilies.family_monster_vein?.name).toBe('Màquines dels Teixidors');
    expect(
      state.maps[VEIN]?.secrets.find((each) => each.id === 'secret_weavers_door')?.text,
    ).toContain('teler');
  });

  it('renames old campaigns, but leaves what the master changed', () => {
    const renewed = withWeavers(older(), sampleCampaign());
    expect(renewed.monsters[BEETLE]?.name).toBe('Llançadora');
    expect(renewed.monsters.monster_quartz_guardian?.name).toBe('El meu guardià');
    const secrets = renewed.maps[VEIN]?.secrets ?? [];
    expect(secrets.find((each) => each.id === 'secret_1')?.text).toContain('Porta dels Teixidors');
    expect(secrets.some((each) => each.id === 'secret_weavers_door')).toBe(true);
  });

  it('leaves a campaign that is already up to date as it is', () => {
    const state = sampleCampaign();
    expect(withWeavers(state, sampleCampaign())).toBe(state);
  });
});
