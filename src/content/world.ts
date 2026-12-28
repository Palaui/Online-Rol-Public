import { readWorld, type WorldContent } from '../core/online/worldFile.ts';
import file from './world.json' with { type: 'json' };

const written = file as { readonly base: string; readonly world: unknown };

export const WORLD_BASE = written.base;

let content: WorldContent | null = null;

export function worldContent(): WorldContent {
  content ??= readWorld(written.world);
  return content;
}
