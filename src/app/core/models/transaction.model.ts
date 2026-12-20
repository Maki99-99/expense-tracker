// core/models/transaction.model.ts
export type TransactionType = 'expense' | 'income';

export interface Transaction {
  readonly id: string;
  readonly amount: number; // in millimes (integer), never a decimal
  readonly type: TransactionType;
  readonly categoryId: string; // empty string = no category
  readonly date: Date;
  readonly note: string;
}

/** What the form produces: a transaction that has no id yet. */
export type TransactionInput = Omit<Transaction, 'id'>; 