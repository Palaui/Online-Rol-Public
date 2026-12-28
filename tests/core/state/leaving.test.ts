import { describe, expect, it } from 'vitest';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MEADOW = 'map_goat_meadow';

function atTheSignpost(): { state: GameState; exit: { x: number; y: number } } {
  const started = reduce(
    { ...startedCampaign(), profile: 'master' },
    {
      type: 'startFight',
      map: MEADOW,
      characters: Object.keys(startedCampaign().characters),
      monsters: [],
      exploring: true,
    },
  );
  const party = (started.fight as Fight).fighters.map((each, index) => [each.id, 20 - index]);
  const rolled = reduce(started, {
    type: 'rollInitiative',
    faces: Object.fromEntries(party),
    at: 0,
    reason: '',
  });
  const fight = rolled.fight as Fight;
  const exit = started.maps[MEADOW]?.exits.find((each) => each.to === null)?.tile;
  if (!exit) {
    throw new Error('no walk-out exit');
  }
  return {
    exit,
    state: {
      ...rolled,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each, index) =>
          index === 0 ? { ...each, tile: { x: exit.x + 1, y: exit.y } } : each,
        ),
      },
    },
  };
}

describe('walking out of a map (Mechanics 6.5)', () => {
  it('asks the party, and leaves when most of it agrees', () => {
    const { state, exit } = atTheSignpost();
    const fighter = state.fight?.fighters[0];
    const proposer = fighter?.source.kind === 'character' ? fighter.source.id : '';
    const proposed = reduce(state, { type: 'takeExit', fighter: fighter?.id ?? '', tile: exit });
    expect(proposed.fight?.leaving?.votes).toEqual({});
    expect(proposed.log.at(-1)?.kind).toBe('leave_proposed');
    const others = Object.keys(state.characters).filter((id) => id !== proposer);
    const mine = reduce(proposed, { type: 'leaveChoice', choice: 'go', character: proposer });
    const one = reduce(mine, { type: 'leaveChoice', choice: 'go', character: others[0] });
    expect(one.fight?.leaving).toBeDefined();
    const two = reduce(one, { type: 'leaveChoice', choice: 'go', character: others[1] });
    expect(two.fight).toBeNull();
    expect(two.journey.place).toBe(state.journey.place);
    expect(two.log.at(-1)?.kind).toBe('left_map');
  });

  it('stays when half the party says no, and the master can settle it', () => {
    const { state, exit } = atTheSignpost();
    const fighter = state.fight?.fighters[0];
    const proposer = fighter?.source.kind === 'character' ? fighter.source.id : '';
    const proposed = reduce(state, { type: 'takeExit', fighter: fighter?.id ?? '', tile: exit });
    const others = Object.keys(state.characters).filter((id) => id !== proposer);
    const no = reduce(
      reduce(proposed, { type: 'leaveChoice', choice: 'stay', character: others[0] }),
      { type: 'leaveChoice', choice: 'stay', character: others[1] },
    );
    expect(no.fight?.leaving).toBeUndefined();
    expect(no.fight?.exploring).toBe(true);
    expect(reduce(proposed, { type: 'leaveChoice', choice: 'go' }).fight).toBeNull();
    const player = { ...proposed, profile: 'player' as const, selected: others[0] ?? '' };
    expect(reduce(player, { type: 'leaveChoice', choice: 'go', character: others[1] })).toBe(
      player,
    );
  });

  it('asks the one who proposed it too, so a step into the signpost never leaves by mistake', () => {
    const { state, exit } = atTheSignpost();
    const creating = {
      ...state,
      characters: Object.fromEntries(
        Object.entries(state.characters).map(([id, each]) => [id, { ...each, creating: true }]),
      ),
    };
    const fighter = creating.fight?.fighters[0];
    const asked = reduce(creating, { type: 'takeExit', fighter: fighter?.id ?? '', tile: exit });
    expect(asked.fight?.leaving).toBeDefined();
    const by = asked.fight?.leaving?.by ?? '';
    expect(reduce(asked, { type: 'leaveChoice', choice: 'go', character: by }).fight).toBeNull();
  });
});
