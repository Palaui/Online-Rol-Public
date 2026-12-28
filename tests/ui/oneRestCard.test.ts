import { describe, expect, it } from 'vitest';
import { oneAtATime } from '../../src/ui/restCard.ts';

describe('rest cards (playtest: one card piled up per rest in every tab)', () => {
  it('close the card already shown before showing the next one', () => {
    const open: string[] = [];
    let count = 0;
    const show = oneAtATime(() => {
      count += 1;
      const id = `card ${count}`;
      open.push(id);
      return () => {
        open.splice(open.indexOf(id), 1);
      };
    });
    show();
    show();
    show();
    expect(open).toEqual(['card 3']);
  });
});
