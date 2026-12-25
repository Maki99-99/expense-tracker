import { fromDateInputValue, toDateInputValue } from './date';

describe('date utils', () => {
  it('formats a date for an <input type="date"> with leading zeros', () => {
    expect(toDateInputValue(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('reads an <input type="date"> value as local midnight', () => {
    expect(fromDateInputValue('2026-12-20')).toEqual(new Date(2026, 11, 20));
  });
});
