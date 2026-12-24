import { budgetLevel, budgetPercent } from './budget-progress';

describe('budgetPercent', () => {
  it('rounds the share spent', () => {
    expect(budgetPercent(85000, 100000)).toBe(85);
    expect(budgetPercent(1, 3)).toBe(33);
  });

  it('can go over 100', () => {
    expect(budgetPercent(150000, 100000)).toBe(150);
  });

  it('returns 0 when there is no limit', () => {
    expect(budgetPercent(5000, 0)).toBe(0);
  });
});

describe('budgetLevel', () => {
  it('is ok below the threshold', () => {
    expect(budgetLevel(79999, 100000)).toBe('ok');
  });

  it('is a warning from the threshold up to the limit', () => {
    expect(budgetLevel(80000, 100000)).toBe('warning');
    expect(budgetLevel(100000, 100000)).toBe('warning');
  });

  it('is exceeded above the limit', () => {
    expect(budgetLevel(100001, 100000)).toBe('exceeded');
  });

  it('uses a custom threshold', () => {
    expect(budgetLevel(50000, 100000, 50)).toBe('warning');
  });
});
