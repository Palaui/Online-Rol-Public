import { describe, expect, it } from 'vitest';
import { type LabelAsk, layOutLabels } from '../../src/game/world/labelLayout.ts';

const ask = (id: string, x: number, y: number, width = 60): LabelAsk => ({
  id,
  x,
  y,
  width,
  height: 10,
  mark: 20,
});

function box(place: { x: number; y: number; origin: readonly [number, number] }, width: number) {
  return { left: place.x - place.origin[0] * width, top: place.y - place.origin[1] * 10, width };
}

describe('the names on the world map (answer 488 A)', () => {
  it('puts a name under its mark when there is room', () => {
    expect(layOutLabels([ask('a', 100, 100)])).toEqual([
      { id: 'a', x: 100, y: 113, origin: [0.5, 0] },
    ]);
  });

  it('moves a name that would cover another, so no two names ever overlap', () => {
    const placed = layOutLabels([ask('a', 100, 100), ask('b', 140, 100), ask('c', 120, 130)]);
    expect(placed.map((each) => each.id)).toEqual(['a', 'b', 'c']);
    const boxes = placed.map((each) => box(each, 60));
    for (const [index, one] of boxes.entries()) {
      for (const other of boxes.slice(index + 1)) {
        const apart =
          one.left + one.width <= other.left ||
          other.left + other.width <= one.left ||
          one.top + 10 <= other.top ||
          other.top + 10 <= one.top;
        expect(apart).toBe(true);
      }
    }
  });

  it('leaves out a name with no room left rather than covering others', () => {
    const crowd = Array.from({ length: 12 }, (_, index) => ask(`p${index}`, 100 + index, 100));
    expect(layOutLabels(crowd).length).toBeLessThan(crowd.length);
  });

  it('keeps a name on screen when the mark is at its edge', () => {
    const screen = { left: 0, top: 0, width: 200, height: 200 };
    const [edge] = layOutLabels([ask('a', 190, 100)], screen);
    const placed = edge && box(edge, 60);
    expect(placed && placed.left >= 0 && placed.left + 60 <= 200).toBe(true);
  });

  it('keeps a name off the raised pin of the place below it (bug: the Fita covered the Vena Blava)', () => {
    const fita = { ...ask('fita', 100, 100), above: 28 };
    const vena = { ...ask('vena', 100, 140), above: 28 };
    const [fitaPlace] = layOutLabels([vena, fita]).filter((each) => each.id === 'fita');
    const label = fitaPlace && box(fitaPlace, 60);
    const pin = { left: 90, top: 140 - 28, width: 20, height: 38 };
    const clear =
      !label ||
      label.left + 60 <= pin.left ||
      pin.left + pin.width <= label.left ||
      label.top + 10 <= pin.top ||
      pin.top + pin.height <= label.top;
    expect(clear).toBe(true);
  });
});
