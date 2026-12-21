// core/models/transaction.model.ts
export type TransactionSource = 'manual' | 'csv' | 'planned';

export interface Transaction {
  readonly id: string;
  readonly amount: number; // in millimes (integer), never a decimal
  readonly date: Date;
  readonly categoryId: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly source: TransactionSource;
  readonly createdAt: Date;
}

/** What the form produces: only the fields the user can edit. */
export type TransactionInput = Pick<
  Transaction,
  'amount' | 'date' | 'categoryId' | 'description' | 'tags'
>;
