import { text } from '../content/text/texts.ts';
import { HIGHEST_RARITY, LOWEST_RARITY } from '../core/gems/gems.ts';
import { closeButton, element, textButton } from './dom.ts';
import { choices } from './formControls.ts';
import { type ProblemCode, problemText } from './problemText.ts';
import { rarityColor } from './rarityColors.ts';
import { twoTaps } from './twoTaps.ts';

export const RARITIES = Array.from(
  { length: HIGHEST_RARITY - LOWEST_RARITY + 1 },
  (_, index) => LOWEST_RARITY + index,
);

export interface Panel {
  readonly body: HTMLElement;
  readonly refresh: (icon: string, problems: readonly ProblemCode[]) => void;
  readonly say: (icon: string, messages: readonly string[]) => void;
  readonly close: () => void;
}

interface Removal {
  readonly copies: number;
  readonly onDelete: () => void;
}

function removeButton(removal: Removal, close: () => void): HTMLElement[] {
  const remove = twoTaps(text('delete'), () => {
    removal.onDelete();
    close();
  });
  remove.disabled = removal.copies > 0;
  const hint =
    removal.copies > 0
      ? [element('small', 'field__hint', [text('delete_blocked', { value: removal.copies })])]
      : [];
  return [element('div', 'editor__remove', [remove, ...hint])];
}

export function openPanel(
  root: HTMLElement,
  title: string,
  onSave: () => void,
  removal?: Removal,
  saveLabel = text('save'),
): Panel {
  const overlay = element('div', 'catalogue editor');
  const close = () => overlay.remove();
  const preview = element('div', 'editor__preview');
  const message = element('p', 'editor__problems');
  const body = element('div', 'editor__body');
  const save = textButton('text-button text-button--primary', saveLabel, () => {
    onSave();
    close();
  });
  const cancel = textButton('text-button', text('cancel'), close);
  overlay.append(
    element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [
        element('h2', '', [title]),
        element('div', 'editor__head-tools', [preview, closeButton(text('cancel'), close)]),
      ]),
      body,
      message,
      element('footer', 'editor__footer', [
        ...(removal ? removeButton(removal, close) : []),
        cancel,
        save,
      ]),
    ]),
  );
  root.append(overlay);
  const say = (icon: string, messages: readonly string[]) => {
    preview.innerHTML = icon;
    message.textContent = messages.join(' ');
    save.disabled = messages.length > 0;
  };
  return {
    body,
    say,
    close,
    refresh: (icon, problems) =>
      say(
        icon,
        problems.map((problem) => problemText(problem)),
      ),
  };
}

export function rarityChoices(selected: number, onChoose: (rarity: number) => void): HTMLElement {
  return choices(
    RARITIES.map((rarity) => ({
      value: rarity,
      label: text('rarity_choice', { value: rarity }),
      content: String(rarity),
      color: rarityColor(rarity),
    })),
    selected,
    onChoose,
  );
}
