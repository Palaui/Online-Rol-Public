import { playFight } from '../../src/core/fight/difficulty.ts';
import type { Tile } from '../../src/core/map/battleMap.ts';
import type { MonsterGroup } from '../../src/core/state/fightOpening.ts';
import type { GameState } from '../../src/core/state/gameState.ts';

interface Match {
  readonly map: string;
  readonly monsters?: readonly MonsterGroup[];
  readonly partyAt?: Tile;
}

export function winRate(
  state: GameState,
  match: Match,
  runs: number,
  random: () => number,
): number {
  let wins = 0;
  for (let run = 0; run < runs; run += 1) {
    const played = playFight(
      state,
      {
        map: match.map,
        characters: Object.keys(state.characters),
        monsters: match.monsters ?? [],
        simulated: true,
        ...(match.partyAt ? { partyAt: match.partyAt } : {}),
      },
      random,
    );
    wins += played?.outcome.won ? 1 : 0;
  }
  return wins / runs;
}
