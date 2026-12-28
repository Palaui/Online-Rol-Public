import { availableParallelism } from 'node:os';
import { defineConfig } from 'vitest/config';

const SHARE_OF_CORES = 4;

export default defineConfig({
  test: {
    include: ['tests/lab/**/*.lab.ts'],
    environment: 'node',
    globalSetup: ['tests/lab/joinReports.ts'],
    testTimeout: 6 * 60 * 60 * 1000,
    maxWorkers: Number(
      process.env.LAB_WORKERS ?? Math.max(1, Math.floor(availableParallelism() / SHARE_OF_CORES)),
    ),
  },
});
