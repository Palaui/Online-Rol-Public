import { readFileSync, writeFileSync } from 'node:fs';
import { WebSocket } from 'ws';
import type { BattleMap } from '../src/core/map/battleMap.ts';
import {
  readWorld,
  type WorldContent,
  worldDigest,
  worldFileText,
} from '../src/core/online/worldFile.ts';

const WORLD_FILE = 'src/content/world.json';
const ADDRESS = process.env.ROL_URL ?? 'ws://127.0.0.1:8787/ws';
const LOGIN = process.env.ROL_USER ?? 'master';
const PASSWORD = process.env.ROL_PASSWORD;
const WAIT_MILLISECONDS = 30_000;
const ONLY_DIFF = process.argv.includes('--diff');
const ONLY_BASE = process.argv.includes('--base-only');

function differences(pulled: WorldContent, before: WorldContent): string[] {
  const loose = (content: WorldContent) => content as unknown as Record<string, unknown>;
  return Object.keys(loose(pulled)).flatMap((field) => {
    const now = loose(pulled)[field];
    const was = loose(before)[field];
    const digest = (value: unknown) => worldDigest({ [field]: value } as unknown as WorldContent);
    if (field === 'world' || field === 'creation') {
      return digest(now) === digest(was) ? [] : [field];
    }
    const nowRecord = (now ?? {}) as Record<string, unknown>;
    const wasRecord = (was ?? {}) as Record<string, unknown>;
    const ids = [...new Set([...Object.keys(nowRecord), ...Object.keys(wasRecord)])];
    return ids.flatMap((id) => {
      if (!(id in wasRecord)) {
        return [`${field}: + ${id} (only on the server)`];
      }
      if (!(id in nowRecord)) {
        return [`${field}: - ${id} (only in the code)`];
      }
      return digest(nowRecord[id]) === digest(wasRecord[id]) ? [] : [`${field}: ~ ${id}`];
    });
  });
}

function withStartOf(map: BattleMap, before: BattleMap | undefined): BattleMap {
  if (!before) {
    return map;
  }
  return {
    ...map,
    vendors: map.vendors.map((vendor) => {
      const old = before.vendors.find((each) => each.id === vendor.id);
      return {
        ...vendor,
        stock: vendor.stock.map((item) => {
          const kept = old?.stock.find(
            (each) => JSON.stringify(each.piece) === JSON.stringify(item.piece),
          );
          return kept ? { ...item, left: kept.left } : item;
        }),
      };
    }),
  };
}

function inOrderOf<T>(
  now: Readonly<Record<string, T>>,
  was: Readonly<Record<string, unknown>>,
): Record<string, T> {
  const kept = Object.keys(was).filter((id) => id in now);
  const added = Object.keys(now).filter((id) => !(id in was));
  return Object.fromEntries([...kept, ...added].map((id) => [id, now[id] as T]));
}

function inFileOrder(pulled: WorldContent, before: WorldContent): WorldContent {
  const loose = pulled as unknown as Record<string, unknown>;
  const old = before as unknown as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(loose).map(([field, value]) => [
      field,
      field === 'world' || field === 'creation'
        ? value
        : inOrderOf(
            value as Record<string, unknown>,
            (old[field] ?? {}) as Record<string, unknown>,
          ),
    ]),
  ) as unknown as WorldContent;
}

function keptStart(unordered: WorldContent, before: WorldContent): WorldContent {
  const pulled = inFileOrder(unordered, before);
  return {
    ...pulled,
    maps: Object.fromEntries(
      Object.entries(pulled.maps).map(([id, map]) => [id, withStartOf(map, before.maps[id])]),
    ),
    places: Object.fromEntries(
      Object.entries(pulled.places).map(([id, place]) => [
        id,
        { ...place, discovered: before.places[id]?.discovered ?? place.discovered },
      ]),
    ),
    paths: Object.fromEntries(
      Object.entries(pulled.paths).map(([id, path]) => [
        id,
        { ...path, discovered: before.paths[id]?.discovered ?? path.discovered },
      ]),
    ),
  };
}

const local = ADDRESS.includes('?as=');
if (!local && !PASSWORD) {
  console.error('Set ROL_PASSWORD (the master’s password on the site) to pull the world.');
  process.exit(1);
}
const before = readWorld(
  (JSON.parse(readFileSync(WORLD_FILE, 'utf8')) as { world: unknown }).world,
);
const headers = local
  ? {}
  : { Authorization: `Basic ${Buffer.from(`${LOGIN}:${PASSWORD}`).toString('base64')}` };
const socket = new WebSocket(ADDRESS, { headers });
const giveUp = setTimeout(() => {
  console.error('The server did not send the world in time.');
  process.exit(1);
}, WAIT_MILLISECONDS);
socket.on('message', (data) => {
  const message = JSON.parse(data.toString()) as { type: string; world?: unknown };
  if (message.type === 'welcome') {
    socket.send(JSON.stringify({ type: 'exportWorld' }));
    return;
  }
  if (message.type === 'refused') {
    console.error('The server refused: only the master can pull the world.');
    process.exit(1);
  }
  if (message.type !== 'world') {
    return;
  }
  const pulled = readWorld(message.world);
  const kept = keptStart(pulled, before);
  const changed = worldDigest(kept) !== worldDigest(before);
  if (ONLY_DIFF) {
    const lines = differences(pulled, before);
    console.log(
      lines.length > 0 ? lines.join('\n') : 'The server and the code have the same world.',
    );
    clearTimeout(giveUp);
    socket.close();
    return;
  }
  if (ONLY_BASE) {
    writeFileSync(WORLD_FILE, worldFileText(before, worldDigest(pulled)));
    console.log('Kept the code’s world; the next deploy gives it to the server.');
    clearTimeout(giveUp);
    socket.close();
    return;
  }
  writeFileSync(WORLD_FILE, worldFileText(kept, worldDigest(pulled)));
  console.log(
    changed
      ? 'The world changed: written to src/content/world.json.'
      : 'The world was already up to date.',
  );
  clearTimeout(giveUp);
  socket.close();
});
socket.on('error', (error) => {
  console.error(`Could not reach the server: ${error.message}`);
  process.exit(1);
});
