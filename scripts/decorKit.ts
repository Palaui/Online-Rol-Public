import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';
import { ART_PIXELS_PER_SQUARE } from '../src/game/map/artKit.ts';

const SOURCE = process.env.ART_SOURCE ?? '.local/art-source';
const TARGET = join('public', 'art', '2mt', 'decor');
const CATALOGUE = join('src', 'content', 'decor.json');
const GRIME = 'Grime-Shine-Assets/Grime & Shine Assets/Assets/Assets - 300 DPI (Print)';

interface Pack {
  readonly key: string;
  readonly folders: readonly string[];
  readonly dpi: number;
  readonly group: string;
}

const PACKS: readonly Pack[] = [
  {
    key: 'furniture',
    folders: ['Furniture-Map-Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'furniture',
  },
  {
    key: 'tavern',
    folders: ['Typical-Tavern/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'tavern',
  },
  { key: 'castle', folders: ['Castle-Furniture/Highres'], dpi: 300, group: 'furniture' },
  {
    key: 'broken',
    folders: ['Broken-Furniture-Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'ruin',
  },
  {
    key: 'building',
    folders: ['Medieval-Building-Map-Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'building',
  },
  { key: 'basic', folders: ['Basic-Building-Assets/Assets, 300 DPI'], dpi: 300, group: 'building' },
  {
    key: 'dungeon',
    folders: ['Dungeon-Wall-Floor-Assets/Assets - 300 DPI (Print)/Neutral Stone'],
    dpi: 300,
    group: 'dungeon',
  },
  {
    key: 'rooms',
    folders: ['Dungeon-Room-Builder/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'dungeon',
  },
  {
    key: 'dtiles',
    folders: ['Dungeon-Map-Tiles/Dungeon Map Tiles/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'dungeon',
  },
  { key: 'cave', folders: ['Cave-Room-Builder/300 DPI'], dpi: 300, group: 'cave' },
  {
    key: 'cliffs',
    folders: ['Natural-Walls-Cliffs/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'cave',
  },
  {
    key: 'market',
    folders: ['Marketplace-Map-Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'market',
  },
  { key: 'food', folders: ['Food-Assets/Assets - 150 DPI (VTT)'], dpi: 150, group: 'food' },
  { key: 'treasure', folders: ['Treasure-Assets/Assets (300 DPI)'], dpi: 300, group: 'treasure' },
  {
    key: 'camp',
    folders: ['Bandit-Camp-Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'camp',
  },
  {
    key: 'forest',
    folders: [
      'Forest-Floor-Map-Assets/Assets - 300 DPI',
      'Forest-Fungi-Map-Assets/Assets - 300 DPI',
    ],
    dpi: 300,
    group: 'nature',
  },
  {
    key: 'trees',
    folders: [
      'Forest-Treetop-Map-Assets/Assets - 300 DPI',
      'Fallen-Tree-Map-Assets/Fallen Tree Map Assets/Assets - 300 DPI (Print)',
    ],
    dpi: 300,
    group: 'nature',
  },
  {
    key: 'road',
    folders: ['Grass-Road-Assets-2/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'nature',
  },
  { key: 'river', folders: ['River-Water-Assets/Assets'], dpi: 300, group: 'water' },
  { key: 'desert', folders: ['Desert-Map-Assets/Assets - 300 DPI'], dpi: 300, group: 'nature' },
  { key: 'snow', folders: ['Snowy-Winter-Assets/Assets - 300 DPI'], dpi: 300, group: 'nature' },
  {
    key: 'statue',
    folders: ['Statue-Map-Assets/Statue Map Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'statue',
  },
  {
    key: 'bones',
    folders: ['Monster-Bone-Map-Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'ruin',
  },
  {
    key: 'damage',
    folders: ['Battle-Damage-Assets/Assets - 300 DPI (Print)'],
    dpi: 300,
    group: 'ruin',
  },
  {
    key: 'grime',
    folders: [
      'Dirt & Soot',
      'Scuffs & Cracks',
      'Splatter & Puddles',
      'Webs',
      'Tracks',
      'Crumbs',
    ].map((folder) => `${GRIME}/${folder}`),
    dpi: 300,
    group: 'grime',
  },
  { key: 'light', folders: [`${GRIME}/Lighting`], dpi: 300, group: 'light' },
];

const PICTURES = new Set(['.png', '.webp']);

function filesIn(folder: string): string[] {
  const full = join(SOURCE, folder);
  return readdirSync(full).flatMap((name) => {
    const path = join(full, name);
    if (statSync(path).isDirectory()) {
      return filesIn(join(folder, name));
    }
    return PICTURES.has(extname(name).toLowerCase()) && !name.startsWith('._') ? [path] : [];
  });
}

const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

const round = (value: number) => Math.round(value * 100) / 100;

mkdirSync(TARGET, { recursive: true });
const catalogue: { key: string; group: string; name: string; w: number; h: number }[] = [];
const seen = new Set<string>();
for (const pack of PACKS) {
  for (const folder of pack.folders) {
    for (const file of filesIn(folder)) {
      const name = basename(file, extname(file));
      const key = `${pack.key}-${slug(name)}`;
      if (seen.has(key) || /texture|^map\b/i.test(name)) {
        continue;
      }
      seen.add(key);
      const trimmed = await sharp(file).trim().toBuffer({ resolveWithObject: true });
      const w = trimmed.info.width / pack.dpi;
      const h = trimmed.info.height / pack.dpi;
      const width = Math.max(4, Math.round(w * ART_PIXELS_PER_SQUARE));
      await sharp(trimmed.data)
        .resize({ width })
        .webp({ quality: 82 })
        .toFile(join(TARGET, `${key}.webp`));
      catalogue.push({ key, group: pack.group, name, w: round(w), h: round(h) });
    }
  }
  console.log(`${pack.key}: ${catalogue.length}`);
}
catalogue.sort((a, b) => a.key.localeCompare(b.key));
writeFileSync(CATALOGUE, `${JSON.stringify(catalogue, null, 1)}\n`);
console.log(`${catalogue.length} pieces`);
