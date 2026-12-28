const POP_CLASS = 'slot--pop';
const UP_CLASS = 'stat--up';
const DOWN_CLASS = 'stat--down';

interface SheetMemory {
  readonly pieces: Map<string, string>;
  readonly stats: Map<string, number>;
}

export function createSheetMemory(): SheetMemory {
  return { pieces: new Map(), stats: new Map() };
}

export function animateChanges(root: HTMLElement, memory: SheetMemory): void {
  for (const slot of root.querySelectorAll<HTMLElement>('[data-slot]')) {
    const key = slot.dataset.slot ?? '';
    const piece = slot.dataset.piece ?? '';
    const before = memory.pieces.get(key);
    if (before !== undefined && before !== piece && piece !== '') {
      slot.classList.add(POP_CLASS);
    }
    memory.pieces.set(key, piece);
  }
  for (const stat of root.querySelectorAll<HTMLElement>('[data-stat]')) {
    const key = stat.dataset.stat ?? '';
    const value = Number(stat.dataset.value);
    const before = memory.stats.get(key);
    if (before !== undefined && before !== value) {
      stat.classList.add(value > before ? UP_CLASS : DOWN_CLASS);
    }
    memory.stats.set(key, value);
  }
}
