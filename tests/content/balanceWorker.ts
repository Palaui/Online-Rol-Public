import { parentPort } from 'node:worker_threads';
import { type BalanceJob, runJob } from './balanceJobs.ts';

parentPort?.on('message', ({ index, job }: { index: number; job: BalanceJob }) => {
  parentPort?.postMessage({ index, result: runJob(job) });
});
