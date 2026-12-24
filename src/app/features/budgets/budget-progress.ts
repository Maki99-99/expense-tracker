// features/budgets/budget-progress.ts
/** Default alert threshold, in percent (the spec's default). */
export const ALERT_THRESHOLD = 80;

export type BudgetLevel = 'ok' | 'warning' | 'exceeded';

/** Share of the budget already spent, rounded to a whole percent. */
export function budgetPercent(spent: number, limit: number): number {
  return limit > 0 ? Math.round((spent / limit) * 100) : 0;
}

/** ok below the threshold, warning from the threshold up to the limit, exceeded above the limit. */
export function budgetLevel(
  spent: number,
  limit: number,
  threshold = ALERT_THRESHOLD,
): BudgetLevel {
  if (spent > limit) {
    return 'exceeded';
  }
  return spent * 100 >= limit * threshold ? 'warning' : 'ok';
}
