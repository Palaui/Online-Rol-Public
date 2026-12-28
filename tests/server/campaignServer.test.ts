import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createCampaignFile, keptBackups } from '../../server/campaignFile.ts';
import { attachCampaignServer, type CampaignServer } from '../../server/campaignServer.ts';
import { createCampaignShelf } from '../../server/campaignShelf.ts';
import { freshCampaign, playerCharacter, seedCampaign } from '../../server/seed.ts';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { CAMPAIGN_PATH, type ServerMessage } from '../../src/core/online/protocol.ts';
import {
  readWorld,
  type WorldContent,
  worldDigest,
  worldOf,
} from '../../src/core/online/worldFile.ts';

const running: { http: Server; campaign: CampaignServer; folder: string }[] = [];
const HEART = 'gem_passive_brave_heart';

afterEach(async () => {
  for (const { http, campaign, folder } of running.splice(0)) {
    campaign.close();
    await new Promise((resolve) => http.close(resolve));
    rmSync(folder, { recursive: true, force: true });
  }
});

async function startServer(
  folder = mkdtempSync(join(tmpdir(), 'campaign-')),
  world?: { content: WorldContent; base: string },
  warn: (message: string) => void = () => {},
) {
  const file = createCampaignShelf(folder, seedCampaign);
  const http = createServer();
  const campaign = attachCampaignServer(http, {
    shelf: file,
    fresh: freshCampaign,
    character: playerCharacter,
    ...(world ? { world } : {}),
    warn,
    loginOf: (request) => new URL(request.url ?? '/', 'http://localhost').searchParams.get('as'),
  });
  running.push({ http, campaign, folder });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  const { port } = http.address() as AddressInfo;
  return { url: `ws://127.0.0.1:${port}${CAMPAIGN_PATH}`, file, folder };
}

interface Client {
  send(message: unknown): void;
  next(): Promise<ServerMessage>;
  closed: Promise<number>;
}

async function connect(url: string, login: string): Promise<Client> {
  const socket = new WebSocket(`${url}?as=${login}`);
  const inbox: ServerMessage[] = [];
  const waiting: ((message: ServerMessage) => void)[] = [];
  socket.on('message', (data) => {
    const message = JSON.parse(data.toString()) as ServerMessage;
    const waiter = waiting.shift();
    if (waiter) {
      waiter(message);
    } else {
      inbox.push(message);
    }
  });
  const closed = new Promise<number>((resolve) => socket.once('close', resolve));
  await new Promise((resolve, reject) => {
    socket.once('open', resolve);
    socket.once('error', reject);
  });
  return {
    send: (message) => socket.send(JSON.stringify(message)),
    next: () => {
      const ready = inbox.shift();
      return ready ? Promise.resolve(ready) : new Promise((resolve) => waiting.push(resolve));
    },
    closed,
  };
}

async function until<T extends ServerMessage['type']>(
  client: Client,
  type: T,
): Promise<Extract<ServerMessage, { type: T }>> {
  let message = await client.next();
  while (message.type !== type) {
    message = await client.next();
  }
  return message as Extract<ServerMessage, { type: T }>;
}

const build = {
  type: 'act',
  action: {
    type: 'chooseStart',
    character: SAMPLE_CHARACTER,
    passives: [HEART, HEART, HEART, HEART, HEART, HEART],
    weapon: 0,
  },
};

describe('campaign server (Platforms 2.2)', () => {
  it('welcomes each login with its seat, and shares a player’s change with everyone', async () => {
    const { url } = await startServer();
    const master = await connect(url, 'master');
    const nil = await connect(url, 'nil');
    const welcome = await nil.next();
    expect(welcome.type === 'welcome' && welcome.seat).toEqual({ login: 'nil', role: 'player' });
    expect(welcome.type === 'welcome' && welcome.state.selected).toBe(SAMPLE_CHARACTER);
    expect((await master.next()).type).toBe('welcome');
    nil.send(build);
    const seen = await master.next();
    expect(seen.type === 'changes' && seen.changes[0]?.id).toBe(SAMPLE_CHARACTER);
    const own = await nil.next();
    expect(own.type === 'changes' && own.hand).toBeNull();
  });

  it('refuses a change to someone else’s character, and closes a socket with no login', async () => {
    const { url } = await startServer();
    const lluc = await connect(url, 'lluc');
    await lluc.next();
    lluc.send(build);
    expect(await lluc.next()).toEqual({ type: 'refused', reason: 'not_allowed' });
    const nobody = await connect(url, '');
    expect(await nobody.closed).toBe(4401);
  });

  it('saves the campaign on disk and starts from it again', async () => {
    const first = await startServer();
    const nil = await connect(first.url, 'nil');
    await nil.next();
    nil.send(build);
    await nil.next();
    first.file.flush();
    expect(readdirSync(first.folder)).toContain('campaign.json');
    const again = createCampaignFile(first.folder, seedCampaign);
    expect(readdirSync(first.folder)).not.toContain('campaigns.json');
    expect(again.load().characters[SAMPLE_CHARACTER]?.passives[0]).toEqual({
      kind: 'gem',
      gem: HEART,
    });
  });

  it('lets the master open a new campaign that shares the world but not the party', async () => {
    const { url, file, folder } = await startServer();
    const master = await connect(url, 'master');
    expect((await master.next()).type).toBe('welcome');
    master.send({ type: 'createCampaign', name: '  Proves  ' });
    const opened = await master.next();
    if (opened.type !== 'welcome') {
      throw new Error('no welcome');
    }
    expect(opened.campaign).toEqual({ id: 'campaign_2', name: 'Proves' });
    expect(Object.values(opened.state.characters).map((each) => each.name)).toEqual(['Personatge']);
    expect(opened.campaigns?.map((each) => each.name)).toEqual(['La Vall', 'Proves']);
    expect((await master.next()).type).toBe('campaigns');
    const nil = await connect(url, 'nil');
    const main = await nil.next();
    expect(main.type === 'welcome' && main.campaign?.id).toBe('main');
    master.send({
      type: 'act',
      action: { type: 'setPlayer', character: 'character_1', player: 'palaui' },
    });
    expect((await master.next()).type).toBe('changes');
    const palaui = await connect(url, 'palaui');
    const own = await palaui.next();
    expect(own.type === 'welcome' && own.campaign?.id).toBe('campaign_2');
    expect(own.type === 'welcome' && own.state.selected).toBe('character_1');
    file.flush();
    expect(readdirSync(folder)).toContain('campaigns.json');
    expect(readdirSync(join(folder, 'campaigns'))).toEqual(['campaign_2']);
  });

  it('shares the master’s world edits with every campaign, as they happen', async () => {
    const { url } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'createCampaign', name: 'Proves' });
    await master.next();
    await master.next();
    const nil = await connect(url, 'nil');
    const welcome = await nil.next();
    const gem = welcome.type === 'welcome' ? welcome.state.gems[HEART] : undefined;
    if (!gem) {
      throw new Error('no heart');
    }
    master.send({
      type: 'act',
      action: { type: 'saveGem', id: HEART, gem: { ...gem, name: 'Cor de lleó' } },
    });
    const seen = await nil.next();
    expect(seen.type === 'changes' && seen.changes.map((change) => change.id)).toEqual([HEART]);
  });

  it('lets only the master open, join or rename campaigns', async () => {
    const { url } = await startServer();
    const nil = await connect(url, 'nil');
    await nil.next();
    nil.send({ type: 'createCampaign', name: 'Meva' });
    expect(await nil.next()).toEqual({ type: 'refused', reason: 'not_allowed' });
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'renameCampaign', campaign: 'main', name: 'Estanyol' });
    const renamed = await master.next();
    expect(renamed.type === 'campaigns' && renamed.campaigns[0]?.name).toBe('Estanyol');
    master.send({ type: 'join', campaign: 'campaign_9' });
    expect(await master.next()).toEqual({ type: 'refused', reason: 'not_allowed' });
  });

  it('lets the master move a player into a campaign, out of it, and close the campaign', async () => {
    const { url, folder } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'createCampaign', name: 'Proves' });
    await master.next();
    await master.next();
    const palaui = await connect(url, 'palaui');
    const first = await palaui.next();
    expect(first.type === 'welcome' && first.campaign?.id).toBe('main');
    master.send({ type: 'assignPlayer', login: 'palaui', campaign: 'campaign_2' });
    const linked = await master.next();
    expect(linked.type === 'changes' && linked.changes.map((each) => each.id)).toEqual([
      'character_1',
    ]);
    const moved = await palaui.next();
    expect(moved.type === 'welcome' && moved.campaign?.id).toBe('campaign_2');
    expect(moved.type === 'welcome' && moved.state.characters.character_1?.name).toBe('Palaui');
    const listed = await master.next();
    expect(
      listed.type === 'campaigns' && listed.campaigns.find((each) => each.id === 'campaign_2'),
    ).toMatchObject({ players: [{ login: 'palaui', character: 'Palaui' }] });
    master.send({ type: 'assignPlayer', login: 'palaui', campaign: null });
    expect((await master.next()).type).toBe('changes');
    expect((await palaui.next()).type).toBe('changes');
    const back = await palaui.next();
    expect(back.type === 'welcome' && back.campaign?.id).toBe('main');
    await master.next();
    master.send({ type: 'deleteCampaign', campaign: 'main' });
    expect(await master.next()).toEqual({ type: 'refused', reason: 'not_allowed' });
    master.send({ type: 'deleteCampaign', campaign: 'campaign_2' });
    const home = await master.next();
    expect(home.type === 'welcome' && home.campaign?.id).toBe('main');
    const left = await master.next();
    expect(left.type === 'campaigns' && left.campaigns.map((each) => each.id)).toEqual(['main']);
    expect(readdirSync(join(folder, 'archived'))[0]).toMatch(/^campaign_2-/);
  });

  it('brings the master back to the last campaign played, even after the server restarts', async () => {
    const { url, folder, file } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'createCampaign', name: 'Proves' });
    let moved = await master.next();
    while (moved.type !== 'welcome') {
      moved = await master.next();
    }
    expect(moved.campaign?.name).toBe('Proves');
    file.flush();
    const again = await startServer(folder);
    const back = await connect(again.url, 'master');
    const first = await back.next();
    expect(first.type === 'welcome' && first.campaign?.name).toBe('Proves');
  });

  it('lets the master restart a campaign, keeping its players with new characters', async () => {
    const { url, folder } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    const palaui = await connect(url, 'palaui');
    await palaui.next();
    master.send({ type: 'assignPlayer', login: 'palaui', campaign: 'main' });
    expect((await master.next()).type).toBe('changes');
    expect((await master.next()).type).toBe('campaigns');
    const linked = await palaui.next();
    expect(linked.type).toBe('changes');
    const own = linked.type === 'changes' ? linked.changes[0]?.id : undefined;
    palaui.send({ ...build, action: { ...build.action, character: own } });
    const built = await palaui.next();
    expect(built.type === 'changes' && built.changes.length).toBe(1);
    await master.next();
    master.send({ type: 'act', action: { type: 'setPlayMode', mode: 'videogame' } });
    let moded = await palaui.next();
    while (moded.type !== 'changes') {
      moded = await palaui.next();
    }
    master.send({ type: 'restartCampaign', campaign: 'main' });
    let fresh = await palaui.next();
    while (fresh.type !== 'welcome') {
      fresh = await palaui.next();
    }
    if (fresh.type !== 'welcome') {
      throw new Error('no welcome');
    }
    expect(fresh.campaign?.id).toBe('main');
    const mine = Object.values(fresh.state.characters).find((each) => each.player === 'palaui');
    expect(mine?.name).toBe('Palaui');
    expect(mine?.passives.every((each) => each === null)).toBe(true);
    expect(mine?.creating).toBe(true);
    expect(fresh.state.playMode).toBe('videogame');
    expect(Object.values(fresh.state.characters).every((each) => each.player !== undefined)).toBe(
      true,
    );
    expect(fresh.state.selected in fresh.state.characters).toBe(true);
    let listed = await master.next();
    while (listed.type !== 'welcome') {
      listed = await master.next();
    }
    listed = await master.next();
    expect(listed.type === 'campaigns' && listed.campaigns[0]?.players).toContainEqual({
      login: 'palaui',
      character: 'Palaui',
    });
    expect(readdirSync(join(folder, 'backups')).some((name) => name.startsWith('restarted-'))).toBe(
      true,
    );
  });

  it('runs the master’s work itself in a videogame campaign', async () => {
    const { url } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'act', action: { type: 'setPlayMode', mode: 'videogame' } });
    const switched = await master.next();
    expect(switched.type === 'changes' && switched.changes).toContainEqual({
      field: 'playMode',
      value: 'videogame',
    });
    master.send({
      type: 'act',
      action: {
        type: 'startFight',
        map: 'map_goat_meadow',
        characters: [SAMPLE_CHARACTER],
        monsters: [{ template: 'monster_grey_wolf', count: 1 }],
      },
    });
    for (let tries = 0; tries < 20; tries += 1) {
      const message = await master.next();
      const fight =
        message.type === 'changes'
          ? message.changes.find((each) => each.field === 'fight')
          : undefined;
      const turn = (fight?.value as { turn?: number } | null | undefined)?.turn;
      if (turn !== undefined && turn >= 0) {
        return;
      }
    }
    throw new Error('the machine never rolled the initiative');
  });

  it('moves a player from one campaign to another without leaving them behind', async () => {
    const { url } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    const until = async (check: (message: ServerMessage) => boolean) => {
      for (let tries = 0; tries < 20; tries += 1) {
        const message = await master.next();
        if (check(message)) {
          return message;
        }
      }
      throw new Error('never came');
    };
    for (const name of ['Proves', 'Altres']) {
      master.send({ type: 'createCampaign', name });
      await until((message) => message.type === 'campaigns');
    }
    master.send({ type: 'assignPlayer', login: 'palaui', campaign: 'campaign_2' });
    await until((message) => message.type === 'campaigns');
    master.send({ type: 'assignPlayer', login: 'palaui', campaign: 'campaign_3' });
    const listed = await until((message) => message.type === 'campaigns');
    const playersIn = (id: string) =>
      listed.type === 'campaigns'
        ? listed.campaigns.find((each) => each.id === id)?.players.map((each) => each.login)
        : [];
    expect(playersIn('campaign_2')).toEqual([]);
    expect(playersIn('campaign_3')).toEqual(['palaui']);
    master.send({ type: 'join', campaign: 'campaign_2' });
    const left = await until((message) => message.type === 'welcome');
    expect(
      left.type === 'welcome' &&
        Object.values(left.state.characters).some((each) => each.player === 'palaui'),
    ).toBe(false);
  });

  it('takes the code’s world when the server’s was not edited since the last pull, or keeps its own', async () => {
    const seeded = worldOf(seedCampaign());
    const gem = seeded.gems[HEART];
    if (!gem) {
      throw new Error('no heart');
    }
    const edited: WorldContent = {
      ...seeded,
      gems: { ...seeded.gems, [HEART]: { ...gem, name: 'Cor de lleó' } },
    };
    const clean = await startServer(undefined, { content: edited, base: worldDigest(seeded) });
    const nil = await connect(clean.url, 'nil');
    const welcome = await nil.next();
    expect(welcome.type === 'welcome' && welcome.state.gems[HEART]?.name).toBe('Cor de lleó');
    const warnings: string[] = [];
    const busy = await startServer(undefined, { content: edited, base: 'edited-since' }, (each) =>
      warnings.push(each),
    );
    const greta = await connect(busy.url, 'greta');
    const kept = await greta.next();
    expect(kept.type === 'welcome' && kept.state.gems[HEART]?.name).toBe(gem.name);
    expect(warnings).toHaveLength(1);
  });

  it('gives the master the world to pull, and nobody else', async () => {
    const { url } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'exportWorld' });
    const sent = await master.next();
    expect(sent.type).toBe('world');
    if (sent.type === 'world') {
      expect(worldDigest(readWorld(sent.world))).toBe(worldDigest(worldOf(sampleCampaign())));
    }
    const nil = await connect(url, 'nil');
    await nil.next();
    nil.send({ type: 'exportWorld' });
    expect(await nil.next()).toEqual({ type: 'refused', reason: 'not_allowed' });
  });

  it('lets the master go back to a saved copy, keeping one of what was replaced', async () => {
    const { url, file } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    file.flush();
    file.keepCopy('main', 'restarted');
    const nil = await connect(url, 'nil');
    await nil.next();
    nil.send(build);
    await until(master, 'changes');
    master.send({ type: 'listCopies', campaign: 'main' });
    const { copies } = await until(master, 'copies');
    const kept = copies.find((copy) => copy.startsWith('restarted-'));
    expect(kept).toBeDefined();
    nil.send({ type: 'listCopies', campaign: 'main' });
    expect(await until(nil, 'refused')).toEqual({ type: 'refused', reason: 'not_allowed' });
    master.send({ type: 'restoreCopy', campaign: 'main', copy: kept });
    const back = await until(master, 'welcome');
    expect(back.state.characters[SAMPLE_CHARACTER]?.passives[0]).not.toEqual({
      kind: 'gem',
      gem: HEART,
    });
    master.send({ type: 'restoreCopy', campaign: 'main', copy: '../campaign' });
    expect(await until(master, 'refused')).toEqual({ type: 'refused', reason: 'not_allowed' });
    expect(file.copies('main').some((copy) => copy.startsWith('replaced-'))).toBe(true);
  });

  it('keeps every backup of the last two days played and the last of each older day', () => {
    const names = [
      'campaign-202610010900',
      'campaign-202610011800',
      'campaign-202610200900',
      'campaign-202610201800',
      'campaign-202611020900',
      'campaign-202611021000',
      'campaign-202611030900',
      'campaign-202611030915',
      'restarted-202610010800',
    ];
    expect(keptBackups(names)).toEqual([
      'campaign-202610011800',
      'campaign-202610201800',
      'campaign-202611020900',
      'campaign-202611021000',
      'campaign-202611030900',
      'campaign-202611030915',
    ]);
  });

  it('keeps a player’s problem report with the campaign as it was, for the master to pull', async () => {
    const { url } = await startServer();
    const palaui = await connect(url, 'palaui');
    await palaui.next();
    palaui.send({ type: 'report', text: '  El cofre no s’obre  ', version: 'S 0.22.1' });
    expect(await palaui.next()).toEqual({ type: 'reported' });
    palaui.send({ type: 'exportReports' });
    expect(await palaui.next()).toEqual({ type: 'refused', reason: 'not_allowed' });
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'exportReports' });
    const sent = await master.next();
    expect(sent.type).toBe('reports');
    const [report, ...others] = sent.type === 'reports' ? sent.reports : [];
    expect(others).toEqual([]);
    expect(report).toMatchObject({
      login: 'palaui',
      campaign: 'main',
      version: 'S 0.22.1',
      text: 'El cofre no s’obre',
    });
    expect(report?.state).toHaveProperty('state.characters');
    master.send({ type: 'exportReports', since: report?.at });
    expect(await master.next()).toEqual({ type: 'reports', reports: [] });
  });
  it('runs a fight simulation apart, plays its foes, and keeps the result (Season 25)', async () => {
    const { url } = await startServer();
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'simulate', scenario: 'fight_goat_meadow', choice: 'expected' });
    const opened = await until(master, 'welcome');
    expect(opened.campaign?.name).toBe('Simulació · Prat de les Cabres');
    const party = opened.state.fight?.fighters.filter((each) => each.side === 'party') ?? [];
    expect(party).toHaveLength(4);
    for (let tries = 0; ; tries += 1) {
      const message = await master.next();
      const fight =
        message.type === 'changes'
          ? message.changes.find((each) => each.field === 'fight')
          : undefined;
      if (((fight?.value as { turn?: number } | null | undefined)?.turn ?? -1) >= 0) {
        break;
      }
      if (tries > 20) {
        throw new Error('the machine never rolled the initiative');
      }
    }
    for (const fighter of party) {
      if (fighter.source.kind === 'character') {
        master.send({
          type: 'act',
          action: { type: 'hurt', character: fighter.source.id, amount: 999 },
        });
      }
    }
    const back = await until(master, 'welcome');
    expect(back.campaign?.id).toBe('main');
    const done = await until(master, 'simulated');
    expect(done.result).toMatchObject({
      login: 'master',
      scenario: 'fight_goat_meadow',
      choice: 'expected',
      gear: 'start',
      won: false,
      fallen: 4,
      partySize: 4,
    });
    master.send({ type: 'exportSimulations' });
    const kept = await until(master, 'simulations');
    expect(kept.results).toEqual([done.result]);
  });

  it('lets the master leave a simulation, keeping nothing, and refuses it to players', async () => {
    const { url, file } = await startServer();
    const palaui = await connect(url, 'palaui');
    await palaui.next();
    palaui.send({ type: 'simulate', scenario: 'fight_goat_meadow', choice: 'expected' });
    expect(await until(palaui, 'refused')).toEqual({ type: 'refused', reason: 'not_allowed' });
    const master = await connect(url, 'master');
    await master.next();
    master.send({ type: 'simulate', scenario: 'fight_goat_meadow', choice: 'muchStronger' });
    expect((await until(master, 'welcome')).campaign?.id).toMatch(/^simulation_/);
    master.send({ type: 'leaveSimulation' });
    expect((await until(master, 'welcome')).campaign?.id).toBe('main');
    expect(file.simulations()).toEqual([]);
    expect(file.list().map((each) => each.id)).toEqual(['main']);
  });
});
