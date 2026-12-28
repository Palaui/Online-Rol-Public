import { text } from '../content/text/texts.ts';
import { DEFAULT_LOOK } from '../core/character/look.ts';
import type { Portrait } from '../core/character/portrait.ts';
import { element, textButton } from './dom.ts';
import { tokenSvg } from './lookPanel.ts';
import { portraitFields } from './portraitEditor.ts';

let opened = false;

export function faceEditor(
  portrait: Portrait,
  chosen: boolean,
  save: (portrait: Portrait | null) => void,
): HTMLElement {
  const badge = element('span', 'face-editor__badge');
  badge.innerHTML = tokenSvg(DEFAULT_LOOK, '', portrait);
  const panel = element('details', 'face-editor', [
    element('summary', 'face-editor__summary', [badge, text('face_editor')]),
    element('p', 'field__hint', [text('face_editor_hint')]),
    ...portraitFields(portrait, '', false, save),
    ...(chosen ? [textButton('text-button', text('face_editor_reset'), () => save(null))] : []),
  ]);
  panel.open = opened;
  panel.addEventListener('toggle', () => {
    opened = panel.open;
  });
  return panel;
}
