import { Worker } from 'node:worker_threads';
import type { BalanceJob, BalanceResult } from './balanceJobs.ts';

const MOST_WORKERS = 5;

function workerCount(jobs: number): number {
  const wanted = Number(process.env.BALANCE_WORKERS ?? MOST_WORKERS);
  return Math.max(1, Math.min(MOST_WORKERS, wanted, jobs));
}

export function inWorkers<T extends BalanceResult>(jobs: readonly BalanceJob[]): Promise<T[]> {
  const results: T[] = new Array(jobs.length);
  let next = 0;
  let done = 0;
  return new Promise((resolve, reject) => {
    if (jobs.length === 0) {
      resolve(results);
      return;
    }
    const workers = Array.from(
      { length: workerCount(jobs.length) },
      () => new Worker(new URL('./balanceWorker.ts', import.meta.url)),
    );
    const finish = () => {
      for (const worker of workers) {
        void worker.terminate();
      }
    };
    const feed = (worker: Worker) => {
      if (next < jobs.length) {
        worker.postMessage({ index: next, job: jobs[next] });
        next += 1;
      }
    };
    for (const worker of workers) {
      worker.on('message', ({ index, result }: { index: number; result: T }) => {
        results[index] = result;
        done += 1;
        if (done === jobs.length) {
          finish();
          resolve(results);
          return;
        }
        feed(worker);
      });
      worker.on('error', (error) => {
        finish();
        reject(error);
      });
      feed(worker);
    }
  });
}
