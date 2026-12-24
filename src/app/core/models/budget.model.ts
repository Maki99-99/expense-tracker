// core/models/budget.model.ts
export interface Budget {
  /** `AAAA-MM_categoryId`: one budget per category and per month. */
  readonly id: string;
  /** Month as `AAAA-MM`. */
  readonly month: string;
  readonly categoryId: string;
  /** Monthly limit in millimes (integer). */
  readonly limit: number;
}

/** What the budget form produces. The id is built from the month and the category. */
export type BudgetInput = Omit<Budget, 'id'>;
