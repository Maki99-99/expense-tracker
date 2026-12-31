import { Transaction } from '../../core/models/transaction.model';
import { totalsByCategory } from '../transactions/transaction-stats';

/** A period of whole days, both ends included (local midnight). */
export interface Period {
  readonly start: Date;
  readonly end: Date;
}

export interface Summary {
  readonly total: number;
  readonly count: number;
  readonly dailyAverage: number;
}

export interface Comparison {
  readonly difference: number;
  /** null when the previous period has no spending (no base to compare with). */
  readonly percent: number | null;
}

export interface CategoryShare {
  readonly categoryId: string;
  readonly total: number;
  readonly percent: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function daysInPeriod(period: Period): number {
  return Math.round((period.end.getTime() - period.start.getTime()) / DAY_MS) + 1;
}

export function isValidPeriod(period: Period): boolean {
  return (
    !Number.isNaN(period.start.getTime()) &&
    !Number.isNaN(period.end.getTime()) &&
    period.start <= period.end
  );
}

/** The period of the same length that ends the day before this one starts. */
export function previousPeriod(period: Period): Period {
  const end = addDays(period.start, -1);
  return { start: addDays(end, -(daysInPeriod(period) - 1)), end };
}

export function transactionsInPeriod(
  transactions: readonly Transaction[],
  period: Period,
): Transaction[] {
  const endExclusive = addDays(period.end, 1);
  return transactions.filter(
    (transaction) => transaction.date >= period.start && transaction.date < endExclusive,
  );
}

export function summarize(transactions: readonly Transaction[], period: Period): Summary {
  const total = transactions.reduce((sum, transaction) => sum + transaction.amount, 0);
  return {
    total,
    count: transactions.length,
    dailyAverage: Math.round(total / daysInPeriod(period)),
  };
}

export function compare(current: number, previous: number): Comparison {
  return {
    difference: current - previous,
    percent: previous === 0 ? null : Math.round(((current - previous) / previous) * 100),
  };
}

export function categoryShares(transactions: readonly Transaction[]): CategoryShare[] {
  const totals = totalsByCategory([...transactions]);
  const grandTotal = totals.reduce((sum, { total }) => sum + total, 0);
  return totals.map(({ categoryId, total }) => ({
    categoryId,
    total,
    percent: grandTotal === 0 ? 0 : Math.round((total / grandTotal) * 100),
  }));
}
