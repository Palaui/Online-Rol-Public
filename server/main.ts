import { createServer } from 'node:http';
import { attachCampaignServer } from './campaignServer.ts';
import { createCampaignShelf } from './campaignShelf.ts';
import { freshCampaign, playerCharacter, repoWorld, seedCampaign, upToDate } from './seed.ts';

const DEFAULT_PORT = 8787;
const HOST = '127.0.0.1';
const LOGIN_HEADER = 'x-remote-user';

const port = Number(process.env.PORT ?? DEFAULT_PORT);
const directory = process.env.STATE_DIRECTORY ?? '.local/campaign';
const warn = (message: string) => console.warn(message);
const shelf = createCampaignShelf(directory, seedCampaign, warn);
const http = createServer((_request, response) => {
  response.writeHead(404).end();
});
const campaign = attachCampaignServer(http, {
  shelf,
  fresh: freshCampaign,
  character: playerCharacter,
  world: repoWorld(),
  warn,
  upToDate,
  loginOf: (request) => {
    const login = request.headers[LOGIN_HEADER];
    return typeof login === 'string' ? login : null;
  },
  refuseOtherPaths: true,
  reliefAtStart: true,
});

http.listen(port, HOST, () => {
  console.log(`Campaign server listening on ${HOST}:${port}, saving in ${directory}`);
});

const stop = () => {
  campaign.close();
  shelf.flush();
  http.close(() => process.exit(0));
};
process.on('uncaughtException', (error) => {
  warn(`Uncaught, saving and restarting: ${error.stack ?? String(error)}`);
  shelf.flush();
  process.exit(1);
});
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
