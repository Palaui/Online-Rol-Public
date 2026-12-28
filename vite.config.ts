import { defineConfig } from 'vite';
import { campaignServerPlugin } from './scripts/campaignServerPlugin.ts';

export default defineConfig({
  base: './',
  plugins: [campaignServerPlugin()],
  server: {
    host: 'localhost',
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'phaser', test: /node_modules[/]phaser[/]/ },
            { name: 'content', test: /src[/]content[/][^/]+\.json$/ },
          ],
        },
      },
    },
  },
});
