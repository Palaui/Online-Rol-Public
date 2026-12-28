import { TYPED_LETTER_MILLISECONDS as LETTER_MS } from '../core/scenes/sceneAuto.ts';

let typing: { key: string; at: number } = { key: '', at: 0 };

function startedAt(key: string): number {
  if (typing.key !== key) {
    typing = { key, at: performance.now() };
  }
  return typing.at;
}

export function typedLine(key: string, line: string, className: string): HTMLElement {
  const shown = performance.now() - startedAt(key);
  const created = document.createElement('p');
  created.className =
    shown >= line.length * LETTER_MS ? `${className} typed typed--done` : `${className} typed`;
  created.setAttribute('aria-label', line);
  let index = 0;
  for (const part of line.split(/(\s+)/)) {
    if (/^\s*$/.test(part)) {
      created.append(part);
      index += part.length;
      continue;
    }
    const word = document.createElement('span');
    word.className = 'typed__word';
    word.setAttribute('aria-hidden', 'true');
    for (const letter of part) {
      const shownLetter = document.createElement('span');
      shownLetter.className = 'typed__letter';
      shownLetter.style.animationDelay = `${index * LETTER_MS - shown}ms`;
      shownLetter.textContent = letter;
      word.append(shownLetter);
      index += 1;
    }
    created.append(word);
  }
  created.addEventListener('click', () => {
    typing = { key, at: Number.NEGATIVE_INFINITY };
    created.classList.add('typed--done');
  });
  return created;
}
