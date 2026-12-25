import { isOverdue, nextMonth } from './planned-dates';

describe('nextMonth', () => {
  it('keeps the same day', () => {
    expect(nextMonth(new Date(2026, 0, 15))).toEqual(new Date(2026, 1, 15));
  });

  it('falls back to the last day of a shorter month', () => {
    expect(nextMonth(new Date(2026, 0, 31))).toEqual(new Date(2026, 1, 28));
    expect(nextMonth(new Date(2028, 0, 31))).toEqual(new Date(2028, 1, 29));
  });

  it('rolls over to the next year', () => {
    expect(nextMonth(new Date(2026, 11, 31))).toEqual(new Date(2027, 0, 31));
  });
});

describe('isOverdue', () => {
  const today = new Date(2026, 11, 20, 15, 30);

  it('is late when due before today', () => {
    expect(isOverdue(new Date(2026, 11, 19), today)).toBe(true);
  });

  it('is not late when due today or later', () => {
    expect(isOverdue(new Date(2026, 11, 20), today)).toBe(false);
    expect(isOverdue(new Date(2026, 11, 21), today)).toBe(false);
  });
});
