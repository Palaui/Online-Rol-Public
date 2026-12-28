import { mountIconHtml } from '../content/mountEmoji.ts';
import { text } from '../content/text/texts.ts';
import { type Mount, type MountIcon, mountBank, mountSpeed } from '../core/mounts/mounts.ts';
import { element } from './dom.ts';

export { mountIconHtml };

export function mountIcon(icon: MountIcon): HTMLElement {
  const box = element('span', 'mount-icon');
  box.innerHTML = mountIconHtml(icon);
  return box;
}

export function speedText(speed: number): string {
  return `×${String(speed).replace('.', ',')}`;
}

export function mountSummary(mount: Mount, tier: number): string {
  return text('mount_summary', {
    speed: speedText(mountSpeed(mount, tier)),
    bank: mountBank(mount, tier),
    grounds: mount.grounds.map((ground) => text(`mount_ground_${ground}`)).join(', '),
  });
}
