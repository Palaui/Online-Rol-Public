import { describe, expect, it } from 'vitest';
import { attackChoicesOf, weaponryOf } from '../../../src/core/fight/attackChoices.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('healing while exploring (answer 747 A)', () => {
  it('lets the healer mend a hurt friend out of combat, spending a use', () => {
    const base = startedCampaign();
    const nil = base.characters.character_nil;
    const starting = base.characters.character_lluc;
    if (!nil || !starting) {
      throw new Error('no party');
    }
    const lluc = {
      ...starting,
      weapons: [
        {
          kind: 'weapon' as const,
          weapon: 'weapon_pilgrim_staff',
          gems: [{ kind: 'gem' as const, gem: 'gem_skill_field_heal' }],
        },
        null,
      ],
    };
    const hurt: GameState = {
      ...base,
      profile: 'master',
      characters: {
        ...base.characters,
        character_nil: { ...nil, wounds: 6 },
        character_lluc: lluc,
      },
    };
    const exploring = reduce(hurt, {
      type: 'startFight',
      map: 'map_riudarenes_market',
      characters: ['character_nil', 'character_lluc'],
      monsters: [],
      exploring: true,
    });
    const fight = exploring.fight as Fight;
    const [nilFighter, llucFighter] = ['character_nil', 'character_lluc'].map((id) =>
      fight.fighters.find((each) => each.source.kind === 'character' && each.source.id === id),
    );
    if (!nilFighter || !llucFighter) {
      throw new Error('no fighters');
    }
    const choice = attackChoicesOf(exploring, lluc).find(
      (each) => weaponryOf(exploring, lluc, each)?.skill.effect === 'heal',
    );
    if (!choice) {
      throw new Error('no heal');
    }
    const beside = reduce(exploring, {
      type: 'moveFighter',
      fighter: llucFighter.id,
      to: { x: nilFighter.tile.x + 1, y: nilFighter.tile.y },
      free: true,
    });
    const healed = reduce(beside, {
      type: 'attack',
      fighter: llucFighter.id,
      choice,
      target: nilFighter.tile,
      face: 15,
      at: 0,
      reason: '',
    });
    expect(healed.characters.character_nil?.wounds ?? 0).toBeLessThan(6);
    expect(healed.fight?.exploring).toBe(true);
    const again = reduce(healed, {
      type: 'attack',
      fighter: llucFighter.id,
      choice,
      target: nilFighter.tile,
      face: 15,
      at: 0,
      reason: '',
    });
    expect(again.characters.character_nil?.wounds ?? 0).toBeLessThan(
      healed.characters.character_nil?.wounds ?? 0,
    );
  });
});
