import { seededRandom } from '../random.ts';
import type { GameState } from '../state/gameState.ts';
import type { StockItem, Vendor } from './shops.ts';

function seedOf(text: string, time: number): number {
  let seed = time;
  for (const letter of text) {
    seed = (seed * 31 + letter.charCodeAt(0)) % 2_147_483_647;
  }
  return seed;
}

function drawnFrom(items: readonly StockItem[], count: number, random: () => number): StockItem[] {
  const left = [...items];
  const drawn: StockItem[] = [];
  while (drawn.length < count && left.length > 0) {
    const [item] = left.splice(Math.floor(random() * left.length), 1);
    if (item) {
      drawn.push({ ...item, drawn: true });
    }
  }
  return drawn;
}

function untoldPlace(state: GameState, random: () => number): string | null {
  const places = Object.values(state.places)
    .filter((place) => !place.discovered)
    .map((place) => place.id)
    .sort();
  return places[Math.floor(random() * places.length)] ?? null;
}

export function restocked(state: GameState, vendor: Vendor, mapId: string): Vendor {
  const pool = vendor.pool;
  if (!pool) {
    return vendor;
  }
  const random = seededRandom(seedOf(`${mapId}/${vendor.id}`, state.journey.time));
  const goods = drawnFrom(pool.items, pool.count, random);
  const place = pool.rumourPrice === undefined ? null : untoldPlace(state, random);
  const rumour: StockItem[] =
    place === null || pool.rumourPrice === undefined
      ? []
      : [
          {
            piece: { kind: 'rumour', about: 'place', id: place },
            price: pool.rumourPrice,
            left: 1,
            drawn: true,
          },
        ];
  return {
    ...vendor,
    stock: [...vendor.stock.filter((item) => !item.drawn), ...goods, ...rumour],
  };
}
