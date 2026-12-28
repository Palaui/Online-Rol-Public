import { describe, expect, it } from 'vitest';
import { scenarioOf, scenarioStart } from '../../src/content/fightScenarios.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { Fight } from '../../src/core/fight/fight.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { turnBanner } from '../../src/ui/turnBanner.ts';

function onTurnOf(id: string): GameState {
  const scenario = scenarioOf('fight_goat_meadow');
  const started = scenario && scenarioStart(sampleCampaign(), scenario, 'start');
  const fight = started?.fight;
  if (!started || !fight) {
    throw new Error('no fight');
  }
  const first = fight.fighters.find(
    (each) => each.id === id || (each.source.kind === 'character' && each.source.id === id),
  );
  const rest = fight.fighters.filter((each) => each !== first).map((each) => each.id);
  const ordered: Fight = { ...fight, order: [first?.id ?? '', ...rest], turn: 0, round: 1 };
  return {
    ...started,
    fight: ordered,
    characters: {
      ...started.characters,
      character_lluc: { ...started.characters.character_lluc, player: 'palaui' } as never,
    },
  };
}

describe('the banner that says whose turn it is (Season 26, answer 820 A)', () => {
  it('names the character and their player, and tells that player it is their turn', () => {
    const state = onTurnOf('character_lluc');
    expect(turnBanner(state, state.fight, { login: 'master', role: 'master' })?.words).toBe(
      'Torn de Lluc · palaui',
    );
    const own = turnBanner(state, state.fight, { login: 'palaui', role: 'player' });
    expect(own?.words).toBe('És el teu torn!');
    expect(own?.yours).toBe(true);
    expect(own?.face).toContain('<svg');
  });

  it('names a foe, and says nothing while exploring or before the initiative', () => {
    const state = onTurnOf('character_lluc');
    const foe = state.fight?.fighters.find((each) => each.side === 'foes');
    const foes = onTurnOf(foe?.id ?? '');
    const banner = turnBanner(foes, foes.fight, undefined);
    expect(banner?.foe).toBe(true);
    expect(banner?.words).toBe(`Torn de ${foe?.name}`);
    const exploring = { ...(state.fight as Fight), exploring: true };
    expect(turnBanner(state, exploring, undefined)).toBeNull();
    expect(turnBanner(state, { ...(state.fight as Fight), turn: -1 }, undefined)).toBeNull();
  });
});

describe('the banner when a foe announces its attack (Season 26, answer 825 A)', () => {
  it('says who does what to whom', () => {
    const state = onTurnOf('character_lluc');
    const foe = state.fight?.fighters.find((each) => each.side === 'foes');
    const lluc = state.fight?.fighters.find(
      (each) => each.source.kind === 'character' && each.source.id === 'character_lluc',
    );
    const foes = onTurnOf(foe?.id ?? '');
    const fight = foes.fight as Fight;
    const announced = {
      ...fight,
      announced: {
        fighter: foe?.id ?? '',
        skillName: 'Mossegada',
        target: lluc?.tile ?? { x: 0, y: 0 },
      },
    };
    expect(turnBanner(foes, announced, undefined)?.words).toBe(`${foe?.name} fa Mossegada a Lluc`);
    const nowhere = {
      ...announced,
      announced: { ...announced.announced, target: { x: 99, y: 99 } },
    };
    expect(turnBanner(foes, nowhere, undefined)?.words).toBe(`${foe?.name} fa Mossegada`);
  });
});
