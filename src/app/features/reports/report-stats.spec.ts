import { Transaction } from '../../core/models/transaction.model';
import {
  Period,
  categoryShares,
  compare,
  daysInPeriod,
  isValidPeriod,
  previousPeriod,
  summarize,
  transactionsInPeriod,
} from './report-stats';

function expense(id: string, categoryId: string, amount: number, date: Date): Transaction {
  return {
    id,
    amount,
    categoryId,
    date,
    description: '',
    tags: [],
    source: 'manual',
    createdAt: date,
  };
}

const december: Period = { start: new Date(2026, 11, 1), end: new Date(2026, 11, 31) };

describe('report-stats', () => {
  it('counts the days of a period, both ends included', () => {
    expect(daysInPeriod(december)).toBe(31);
    expect(daysInPeriod({ start: new Date(2026, 11, 5), end: new Date(2026, 11, 5) })).toBe(1);
  });

  it('rejects a period that ends before it starts', () => {
    expect(isValidPeriod(december)).toBe(true);
    expect(isValidPeriod({ start: december.end, end: december.start })).toBe(false);
    expect(isValidPeriod({ start: new Date('x'), end: december.end })).toBe(false);
  });

  it('builds the previous period of the same length', () => {
    const previous = previousPeriod(december);
    expect(previous.start).toEqual(new Date(2026, 9, 31));
    expect(previous.end).toEqual(new Date(2026, 10, 30));
    expect(previousPeriod({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 14) })).toEqual({
      start: new Date(2026, 11, 1),
      end: new Date(2026, 11, 7),
    });
  });

  it('keeps only the transactions inside the period, last day included', () => {
    const inside = [
      expense('a', 'c1', 1000, new Date(2026, 11, 1)),
      expense('b', 'c1', 2000, new Date(2026, 11, 31, 18, 30)),
    ];
    const outside = [
      expense('c', 'c1', 3000, new Date(2026, 10, 30, 23, 59)),
      expense('d', 'c1', 4000, new Date(2027, 0, 1)),
    ];
    expect(transactionsInPeriod([...inside, ...outside], december)).toEqual(inside);
  });

  it('computes the total and the daily average', () => {
    const week: Period = { start: new Date(2026, 11, 1), end: new Date(2026, 11, 7) };
    const summary = summarize(
      [
        expense('a', 'c1', 7000, new Date(2026, 11, 2)),
        expense('b', 'c2', 3500, new Date(2026, 11, 3)),
      ],
      week,
    );
    expect(summary).toEqual({ total: 10500, count: 2, dailyAverage: 1500 });
  });

  it('compares with the previous period', () => {
    expect(compare(150, 100)).toEqual({ difference: 50, percent: 50 });
    expect(compare(50, 100)).toEqual({ difference: -50, percent: -50 });
    expect(compare(100, 0)).toEqual({ difference: 100, percent: null });
  });

  it('gives each category its share of the total, biggest first', () => {
    const shares = categoryShares([
      expense('a', 'c1', 7500, new Date(2026, 11, 2)),
      expense('b', 'c2', 2500, new Date(2026, 11, 3)),
    ]);
    expect(shares).toEqual([
      { categoryId: 'c1', total: 7500, percent: 75 },
      { categoryId: 'c2', total: 2500, percent: 25 },
    ]);
    expect(categoryShares([])).toEqual([]);
  });
});
