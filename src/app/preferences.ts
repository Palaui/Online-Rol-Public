import {
  type Brush,
  SOUND_LEVELS,
  type SoundLevel,
  TEXT_SIZES,
  type TextSize,
} from '../core/map/brush.ts';
import type { KeyValueStorage } from '../platform/storage.ts';

const SOUND_KEY = 'online-rol.sound';
const OLD_LOOK_KEY = 'online-rol.world-look';
const HINTS_KEY = 'online-rol.hints-seen';
const AUTO_KEY = 'online-rol.scene-auto';
const TEXT_SIZE_KEY = 'online-rol.text-size';

function textSize(value: string | null): TextSize {
  return TEXT_SIZES.find((size) => size === value) ?? 'normal';
}

function hintsSeen(value: string | null): string[] {
  try {
    const list: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(list) ? list.filter((each) => typeof each === 'string') : [];
  } catch {
    return [];
  }
}

function soundLevel(value: string | null): SoundLevel | null {
  return SOUND_LEVELS.find((level) => level === value) ?? null;
}

export function keepPreferences(brush: Brush, storage: KeyValueStorage): void {
  storage.remove(OLD_LOOK_KEY);
  const sound = soundLevel(storage.read(SOUND_KEY));
  if (sound) {
    brush.set({ sound });
  }
  brush.set({
    hintsSeen: hintsSeen(storage.read(HINTS_KEY)),
    sceneAuto: storage.read(AUTO_KEY) === 'on',
    textSize: textSize(storage.read(TEXT_SIZE_KEY)),
  });
  let keptSound = brush.get().sound;
  let keptHints = brush.get().hintsSeen;
  let keptAuto = brush.get().sceneAuto;
  let keptSize = brush.get().textSize;
  brush.subscribe((state) => {
    if (state.sound !== keptSound) {
      keptSound = state.sound;
      storage.write(SOUND_KEY, keptSound);
    }
    if (state.hintsSeen !== keptHints) {
      keptHints = state.hintsSeen;
      storage.write(HINTS_KEY, JSON.stringify(keptHints));
    }
    if (state.sceneAuto !== keptAuto) {
      keptAuto = state.sceneAuto;
      storage.write(AUTO_KEY, keptAuto ? 'on' : 'off');
    }
    if (state.textSize !== keptSize) {
      keptSize = state.textSize;
      storage.write(TEXT_SIZE_KEY, keptSize);
    }
  });
}
