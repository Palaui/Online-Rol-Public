import { describe, expect, it } from 'vitest';
import { scenarioOf, scenarioStart } from '../../src/content/fightScenarios.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { Fight } from '../../src/core/fight/fight.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { partyRows } from '../../src/ui/fightHud.ts';

describe('the party panel on a computer (Season 26, answer 826 A)', () => {
  it('lists the party with its players and health, and marks whose turn it is', () => {
    const scenario = scenarioOf('fight_goat_meadow');
    const started = scenario && scenarioStart(sampleCampaign(), scenario, 'start');
    const fight = started?.fight;
    if (!started || !fight) {
      throw new Error('no fight');
    }
    const lluc = fight.fighters.find(
      (each) => each.source.kind === 'character' && each.source.id === 'character_lluc',
    );
    const ordered: Fight = {
      ...fight,
      turn: 0,
      order: [lluc?.id ?? '', ...fight.order.filter((id) => id !== lluc?.id)],
    };
    const hurt = reduce(
      { ...started, fight: ordered },
      { type: 'hurt', character: 'character_lluc', amount: 2 },
    );
    const rows = partyRows(hurt, hurt.fight as Fight, null);
    expect(rows.map((row) => row.fighter.name)).toEqual(['Nil', 'Lluc', 'Greta', 'Berta']);
    const row = rows.find((each) => each.fighter.id === lluc?.id);
    expect(row?.current).toBe(true);
    expect(row?.player).toBe('lluc');
    expect(row?.health).toMatch(/^\d+\/\d+$/);
    const [now, most] = (row?.health ?? '0/0').split('/').map(Number);
    expect((most ?? 0) - (now ?? 0)).toBe(2);
    expect(rows.filter((each) => each.current)).toHaveLength(1);
    const waiting = { ...(hurt.fight as Fight), turn: -1 };
    expect(partyRows(hurt, waiting, null).some((each) => each.current)).toBe(false);
  });
});
