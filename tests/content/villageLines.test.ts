import { describe, expect, it } from 'vitest';
import { personOn } from '../../src/core/map/people.ts';
import { sayingOf } from '../../src/core/quests/quests.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { startedCampaign } from './startingParty.ts';

const MARKET = 'map_riudarenes_market';

describe('what the village says during the first quests (playtest, answer 742 A)', () => {
  it('Tomàs thanks the party when the meadow is clear, before it hands the quest in', () => {
    const base: GameState = reduce(
      { ...startedCampaign(), profile: 'master' },
      { type: 'acceptQuest', quest: 'quest_goat_meadow' },
    );
    const tomas = personOn(base, MARKET, 'person_shepherd');
    if (!tomas) {
      throw new Error('no Tomàs');
    }
    const asked = sayingOf(base, MARKET, tomas);
    const cleared = { ...base, progress: { ...base.progress, wonMaps: ['map_goat_meadow'] } };
    const thanks = sayingOf(cleared, MARKET, tomas);
    expect(thanks).not.toBe(asked);
    expect(thanks).toMatch(/prat/);
    expect(asked).not.toMatch(/tres/);
  });

  it('Pere says the bridge is crossed two by two', () => {
    const state = startedCampaign();
    const lines = Object.values(state.maps).flatMap((map) =>
      map.people.map((person) => person.says ?? ''),
    );
    expect(lines.some((line) => line.includes('s’hi passa de dos en dos'))).toBe(true);
    expect(lines.some((line) => line.includes('d’un en un'))).toBe(false);
  });
});

describe('the Font Negra’s way past the bucks (playtest: the step never ticked through the tunnel)', () => {
  it('ticks inside the secret tunnel, not in the bucks’ corridor', () => {
    const state = startedCampaign();
    const step = state.quests.quest_black_spring?.steps.find((each) => each.id === 'passage');
    const tunnel = state.maps.map_black_spring?.secrets.filter(
      (secret) => secret.kind === 'door' && secret.tile.y === 8,
    );
    expect(step?.check).toMatchObject({ kind: 'seen', map: 'map_black_spring' });
    const tile = step?.check?.kind === 'seen' ? step.check.tile : null;
    expect(
      tunnel?.some((secret) => tile && secret.tile.x === tile.x && secret.tile.y === tile.y),
    ).toBe(true);
  });
});

describe('entering the Cova dels Ratpenats (playtest: the first step did not tick on entering)', () => {
  it('ticks right inside the cave mouth', () => {
    const state = startedCampaign();
    const step = state.quests.quest_lost_miner?.steps.find((each) => each.id === 'mouth');
    expect(step?.check).toEqual({ kind: 'seen', map: 'map_bat_cave', tile: { x: 2, y: 2 } });
  });
});
