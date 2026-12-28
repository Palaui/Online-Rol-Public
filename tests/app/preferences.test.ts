import { describe, expect, it } from 'vitest';
import { keepPreferences } from '../../src/app/preferences.ts';
import { createBrush } from '../../src/core/map/brush.ts';
import type { KeyValueStorage } from '../../src/platform/storage.ts';

function memory(
  start: Record<string, string> = {},
): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...start };
  return {
    data,
    read: (key) => data[key] ?? null,
    write: (key, value) => {
      data[key] = value;
      return true;
    },
    remove: (key) => {
      delete data[key];
    },
  };
}

describe('sound on this device (Screens 4.2)', () => {
  it('comes back as chosen, and ignores a value it does not know', () => {
    const storage = memory();
    const brush = createBrush();
    keepPreferences(brush, storage);
    brush.set({ sound: 'off' });
    const again = createBrush();
    keepPreferences(again, storage);
    expect(again.get().sound).toBe('off');
    const odd = createBrush();
    const before = odd.get().sound;
    keepPreferences(odd, memory({ 'online-rol.sound': 'neon' }));
    expect(odd.get().sound).toBe(before);
  });

  it('forgets the world look an older version kept', () => {
    const storage = memory({ 'online-rol.world-look': 'parchment' });
    keepPreferences(createBrush(), storage);
    expect(storage.data['online-rol.world-look']).toBeUndefined();
  });
});

describe('hints already seen on this device (answer 617 A)', () => {
  it('come back after a reload, and a broken value counts as none', () => {
    const storage = memory();
    const brush = createBrush();
    keepPreferences(brush, storage);
    brush.set({ hintsSeen: ['world', 'sheet'] });
    const again = createBrush();
    keepPreferences(again, storage);
    expect(again.get().hintsSeen).toEqual(['world', 'sheet']);
    const broken = createBrush();
    keepPreferences(broken, memory({ 'online-rol.hints-seen': '{oops' }));
    expect(broken.get().hintsSeen).toEqual([]);
  });
});

describe('the automatic mode of scenes on this device (answer 926 A)', () => {
  it('comes back as it was left', () => {
    const storage = memory();
    const brush = createBrush();
    keepPreferences(brush, storage);
    expect(brush.get().sceneAuto).toBe(false);
    brush.set({ sceneAuto: true });
    const again = createBrush();
    keepPreferences(again, storage);
    expect(again.get().sceneAuto).toBe(true);
  });
});

describe('the text size on this device (answer 929 A)', () => {
  it('comes back as chosen, and is normal for a value it does not know', () => {
    const storage = memory({ 'online-rol.text-size': 'giant' });
    const brush = createBrush();
    keepPreferences(brush, storage);
    expect(brush.get().textSize).toBe('normal');
    brush.set({ textSize: 'huge' });
    const again = createBrush();
    keepPreferences(again, storage);
    expect(again.get().textSize).toBe('huge');
  });
});
