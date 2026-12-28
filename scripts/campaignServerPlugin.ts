import type { Server } from 'node:http';
import type { Plugin } from 'vite';
import { attachCampaignServer } from '../server/campaignServer.ts';
import { createCampaignShelf } from '../server/campaignShelf.ts';
import {
  freshCampaign,
  playerCharacter,
  repoWorld,
  seedCampaign,
  upToDate,
} from '../server/seed.ts';

const DEV_DIRECTORY = '.local/campaign';

export function campaignServerPlugin(): Plugin {
  return {
    name: 'online-rol-campaign-server',
    configureServer(server) {
      const http = server.httpServer as Server | null;
      if (!http) {
        return;
      }
      const shelf = createCampaignShelf(DEV_DIRECTORY, seedCampaign);
      const campaign = attachCampaignServer(http, {
        shelf,
        fresh: freshCampaign,
        character: playerCharacter,
        world: repoWorld(),
        warn: (message) => console.warn(message),
        upToDate,
        loginOf: (request) =>
          new URL(request.url ?? '/', 'http://localhost').searchParams.get('as'),
      });
      http.on('close', () => {
        campaign.close();
        shelf.flush();
      });
    },
  };
}
