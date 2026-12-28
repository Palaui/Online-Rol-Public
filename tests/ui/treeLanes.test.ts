import { describe, expect, it } from 'vitest';
import { treeLanes } from '../../src/ui/treeLanes.ts';

const node = (id: string, rarity: number, ...links: string[]) => ({
  id,
  rarity,
  links: links.map((to) => ({ to })),
});

describe('family tree columns (Screens 2.4)', () => {
  it('keeps each tier in its own column and its variants side by side', () => {
    const lanes = treeLanes([
      node('white', 0, 'green', 'winged', 'wary'),
      node('spider', 1),
      node('green', 1, 'blue'),
      node('winged', 1, 'wingedBlue'),
      node('wary', 1),
      node('blue', 2),
      node('wingedBlue', 2),
    ]);
    expect(Object.fromEntries(lanes ?? [])).toEqual({
      white: 0,
      green: 0,
      winged: 1,
      wary: 2,
      spider: 3,
      blue: 0,
      wingedBlue: 1,
    });
  });

  it('gives up on columns when a rarity has more than four pieces', () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map((id) => node(id, 0));
    expect(treeLanes(many)).toBeNull();
  });
});
