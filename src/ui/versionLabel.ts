export function showVersionLabel(root: HTMLElement, text: string) {
  const label = document.createElement('small');
  label.className = 'version';
  label.textContent = text;
  root.append(label);
}
