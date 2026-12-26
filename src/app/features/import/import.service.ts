import { inject, Injectable, InjectionToken } from '@angular/core';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { AuthService } from '../../core/auth/auth.service';
import { FIRESTORE } from '../../core/firebase/firebase';
import { TransactionInput, TransactionSource } from '../../core/models/transaction.model';

/** Firestore accepts at most 500 writes per batch. */
const MAX_BATCH = 500;
const SOURCE: TransactionSource = 'csv';

export interface Batch {
  add(data: object): void;
  commit(): Promise<void>;
}

/** Opens a batch on the transactions of a user. A token, so that tests need no Firestore. */
export const TRANSACTION_BATCH = new InjectionToken<(uid: string) => Batch>('TRANSACTION_BATCH', {
  providedIn: 'root',
  factory: () => {
    const firestore = inject(FIRESTORE);
    return (uid) => {
      const target = collection(firestore, `users/${uid}/transactions`);
      const batch = writeBatch(firestore);
      return {
        add: (data) => batch.set(doc(target), data),
        commit: () => batch.commit(),
      };
    };
  },
});

/** Thrown when a batch fails: the `saved` first transactions are already in the database. */
export class ImportError extends Error {
  constructor(
    readonly saved: number,
    cause: unknown,
  ) {
    super('CSV import failed', { cause });
  }
}

@Injectable({ providedIn: 'root' })
export class ImportService {
  private readonly openBatch = inject(TRANSACTION_BATCH);
  private readonly authService = inject(AuthService);

  async importAll(transactions: readonly TransactionInput[]): Promise<void> {
    const uid = this.authService.user()?.uid;
    if (!uid) {
      throw new Error('No signed-in user');
    }
    const createdAt = new Date();

    for (let start = 0; start < transactions.length; start += MAX_BATCH) {
      const batch = this.openBatch(uid);
      for (const transaction of transactions.slice(start, start + MAX_BATCH)) {
        batch.add({ ...transaction, source: SOURCE, createdAt });
      }
      try {
        await batch.commit();
      } catch (error) {
        throw new ImportError(start, error);
      }
    }
  }
}