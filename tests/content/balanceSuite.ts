import type { BalanceJob, BalanceResult } from './balanceJobs.ts';

export interface BalanceCheck {
  readonly name: string;
  readonly run: (results: readonly BalanceResult[]) => void;
}

export interface BalanceSuite {
  readonly title: string;
  readonly jobs: readonly BalanceJob[];
  readonly checks: readonly BalanceCheck[];
}
