import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createCampaignShelf } from '../../server/campaignShelf.ts';
import { seedCampaign } from '../../server/seed.ts';

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

function folder(): string {
  const made = mkdtempSync(join(tmpdir(), 'shelf-'));
  folders.push(made);
  return made;
}

describe('the campaign shelf on the server (Platforms 2.3)', () => {
  it('finds the campaigns again from their folders when the index cannot be read', () => {
    const directory = folder();
    mkdirSync(join(directory, 'campaigns', 'campaign_2'), { recursive: true });
    writeFileSync(join(directory, 'campaigns.json'), '{ broken');
    const warnings: string[] = [];
    const shelf = createCampaignShelf(directory, seedCampaign, (message) => warnings.push(message));
    expect(shelf.list().map((each) => each.id)).toEqual(['main', 'campaign_2']);
    expect(warnings).toHaveLength(1);
    expect(existsSync(join(directory, 'campaigns.json'))).toBe(false);
    expect(readdirSync(join(directory, 'backups'))[0]).toMatch(/^unreadable-campaigns-/);
  });
});
