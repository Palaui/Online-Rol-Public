export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  children: readonly (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const created = document.createElement(tag);
  created.className = className;
  created.append(...children);
  return created;
}

export function markupBox<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  markup: string,
): HTMLElementTagNameMap[K] {
  const created = element(tag, className);
  created.innerHTML = markup;
  return created;
}

export function button(className: string, label: string, onClick: () => void): HTMLButtonElement {
  const created = element('button', className);
  created.type = 'button';
  created.setAttribute('aria-label', label);
  created.addEventListener('click', onClick);
  return created;
}

export function textButton(
  className: string,
  label: string,
  onClick: () => void,
): HTMLButtonElement {
  const created = element('button', className, [label]);
  created.type = 'button';
  created.addEventListener('click', onClick);
  return created;
}

const WHY_MILLISECONDS = 3000;

export function blockedBecause(
  button: HTMLButtonElement,
  reason: string | null,
): HTMLButtonElement {
  if (reason === null) {
    return button;
  }
  button.setAttribute('aria-disabled', 'true');
  button.title = reason;
  button.addEventListener(
    'click',
    (event) => {
      event.stopImmediatePropagation();
      event.preventDefault();
      if (button.nextElementSibling?.classList.contains('why-bubble')) {
        return;
      }
      const bubble = element('span', 'why-bubble', [reason]);
      bubble.setAttribute('role', 'status');
      button.after(bubble);
      window.setTimeout(() => bubble.remove(), WHY_MILLISECONDS);
    },
    { capture: true },
  );
  return button;
}

export function requireElement(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) {
    throw new Error(`Missing #${id} element`);
  }
  return found;
}

export function escapedHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

export function closeButton(label: string, onClose: () => void): HTMLButtonElement {
  const created = element('button', 'settings__close', ['✕']);
  created.type = 'button';
  created.setAttribute('aria-label', label);
  created.title = label;
  created.addEventListener('click', onClose);
  return created;
}

export function sureButton(label: string, sure: string, onSure: () => void): HTMLButtonElement {
  const press = textButton('text-button text-button--danger', label, () => {
    if (press.dataset.sure !== 'yes') {
      press.dataset.sure = 'yes';
      press.textContent = sure;
      press.setAttribute('aria-label', sure);
      return;
    }
    onSure();
  });
  return press;
}
