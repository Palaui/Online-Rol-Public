import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import type { SimulationResult } from '../src/core/online/simulation.ts';

const FOLDER = '.local/simulations';
const ADDRESS = process.env.ROL_URL ?? 'ws://127.0.0.1:8787/ws';
const LOGIN = process.env.ROL_USER ?? 'master';
const PASSWORD = process.env.ROL_PASSWORD;
const WAIT_MILLISECONDS = 30_000;

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function table(results: readonly SimulationResult[]): string[] {
  return [
    '| When | Fight | Gear | Result | Rounds | Health lost | Fallen |',
    '|---|---|---|---|---|---|---|',
    ...results.map(
      (result) =>
        `| ${result.at.slice(0, 16).replace('T', ' ')} | ${result.name} | ${result.gear} (${result.choice}) | ${result.won ? 'won' : 'lost'} | ${result.rounds} | ${percent(result.healthLost)} | ${result.fallen}/${result.partySize} |`,
    ),
  ];
}

const local = ADDRESS.includes('?as=');
if (!local && !PASSWORD) {
  console.error('Set ROL_PASSWORD (the master’s password on the site) to pull the simulations.');
  process.exit(1);
}
const headers = local
  ? {}
  : { Authorization: `Basic ${Buffer.from(`${LOGIN}:${PASSWORD}`).toString('base64')}` };
const socket = new WebSocket(ADDRESS, { headers });
const giveUp = setTimeout(() => {
  console.error('The server did not send the simulations in time.');
  process.exit(1);
}, WAIT_MILLISECONDS);
socket.on('message', (data) => {
  const message = JSON.parse(data.toString()) as {
    type: string;
    results?: readonly SimulationResult[];
  };
  if (message.type === 'welcome') {
    socket.send(JSON.stringify({ type: 'exportSimulations' }));
    return;
  }
  if (message.type === 'refused') {
    console.error('The server refused: only the master can pull the simulations.');
    process.exit(1);
  }
  if (message.type !== 'simulations') {
    return;
  }
  const results = message.results ?? [];
  const lines = ['# The master’s simulations', '', ...table(results)];
  mkdirSync(FOLDER, { recursive: true });
  writeFileSync(join(FOLDER, 'simulations.md'), `${lines.join('\n')}\n`);
  writeFileSync(join(FOLDER, 'simulations.json'), JSON.stringify(results, null, 2));
  console.log(lines.join('\n'));
  clearTimeout(giveUp);
  socket.close();
});
socket.on('error', (error) => {
  console.error(`Could not reach the server: ${String(error)}`);
  process.exit(1);
});
