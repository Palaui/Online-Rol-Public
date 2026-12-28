import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import type { ProblemReport } from '../src/core/online/protocol.ts';

const FOLDER = '.local/reports';
const ADDRESS = process.env.ROL_URL ?? 'ws://127.0.0.1:8787/ws';
const LOGIN = process.env.ROL_USER ?? 'master';
const PASSWORD = process.env.ROL_PASSWORD;
const WAIT_MILLISECONDS = 30_000;
const ALL = process.argv.includes('--all');

function latestKept(): string | undefined {
  if (ALL || !existsSync(FOLDER)) {
    return undefined;
  }
  const times = readdirSync(FOLDER)
    .filter((file) => file.endsWith('.json'))
    .map((file) => (JSON.parse(readFileSync(join(FOLDER, file), 'utf8')) as ProblemReport).at)
    .sort();
  return times.at(-1);
}

const local = ADDRESS.includes('?as=');
if (!local && !PASSWORD) {
  console.error('Set ROL_PASSWORD (the master’s password on the site) to pull the reports.');
  process.exit(1);
}
const since = latestKept();
const headers = local
  ? {}
  : { Authorization: `Basic ${Buffer.from(`${LOGIN}:${PASSWORD}`).toString('base64')}` };
const socket = new WebSocket(ADDRESS, { headers });
const giveUp = setTimeout(() => {
  console.error('The server did not send the reports in time.');
  process.exit(1);
}, WAIT_MILLISECONDS);
socket.on('message', (data) => {
  const message = JSON.parse(data.toString()) as {
    type: string;
    reports?: readonly ProblemReport[];
  };
  if (message.type === 'welcome') {
    socket.send(
      JSON.stringify(since ? { type: 'exportReports', since } : { type: 'exportReports' }),
    );
    return;
  }
  if (message.type === 'refused') {
    console.error('The server refused: only the master can pull the reports.');
    process.exit(1);
  }
  if (message.type !== 'reports') {
    return;
  }
  const reports = message.reports ?? [];
  mkdirSync(FOLDER, { recursive: true });
  for (const report of reports) {
    writeFileSync(join(FOLDER, `${report.name}.json`), JSON.stringify(report, null, 2));
    console.log(`${report.at} · ${report.login} · ${report.campaign} · ${report.version}`);
    console.log(`  ${report.text.replace(/\n/g, '\n  ')}`);
  }
  console.log(reports.length === 0 ? 'No new reports.' : `${reports.length} new, in ${FOLDER}.`);
  clearTimeout(giveUp);
  socket.close();
});
socket.on('error', (error) => {
  console.error(`Could not reach the server: ${String(error)}`);
  process.exit(1);
});
