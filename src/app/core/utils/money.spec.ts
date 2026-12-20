import { formatMillimes, toDinars, toMillimes } from './money';

describe('money', () => {
  it('converts dinars to whole millimes without rounding errors', () => {
    expect(toMillimes(12.5)).toBe(12500);
    expect(toMillimes(0.1 + 0.2)).toBe(300);
  });

  it('converts millimes back to dinars', () => {
    expect(toDinars(12500)).toBe(12.5);
  });

  it('formats millimes with three decimals', () => {
    expect(formatMillimes(12500)).toContain('12,500');
  });
});