// features/transactions/services/transaction.service.ts
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { FIRESTORE } from '../../../core/firebase/firebase';
import {
  Transaction,
  TransactionInput,
  TransactionSource,
} from '../../../core/models/transaction.model';

const MAX_LOADED = 50;

function toTransaction(snapshot: QueryDocumentSnapshot): Transaction {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    amount: data['amount'] as number,
    date: (data['date'] as Timestamp).toDate(),
    categoryId: data['categoryId'] as string,
    description: data['description'] as string,
    tags: data['tags'] as string[],
    source: data['source'] as TransactionSource,
    createdAt: (data['createdAt'] as Timestamp).toDate(),
  };
}

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly firestore = inject(FIRESTORE);
  private readonly authService = inject(AuthService);
  private readonly uid = computed(() => this.authService.user()?.uid);

  private readonly _transactions = signal<readonly Transaction[]>([]);
  readonly transactions = this._transactions.asReadonly();

  constructor() {
    // Follows the signed-in user: listens after login, stops and clears after logout.
    effect((onCleanup) => {
      const uid = this.uid();
      if (!uid) {
        this._transactions.set([]);
        return;
      }

      const latest = query(this.collectionOf(uid), orderBy('date', 'desc'), limit(MAX_LOADED));
      const unsubscribe = onSnapshot(latest, (snapshot) =>
        this._transactions.set(snapshot.docs.map(toTransaction)),
      );
      onCleanup(unsubscribe);
    });
  }

  async add(input: TransactionInput, source: TransactionSource = 'manual'): Promise<void> {
    await addDoc(this.collectionOf(this.requireUid()), { ...input, source, createdAt: new Date() });
  }

  async update(id: string, input: TransactionInput): Promise<void> {
    await updateDoc(doc(this.collectionOf(this.requireUid()), id), { ...input });
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.collectionOf(this.requireUid()), id));
  }

  private collectionOf(uid: string) {
    return collection(this.firestore, `users/${uid}/transactions`);
  }

  private requireUid(): string {
    const uid = this.uid();
    if (!uid) {
      throw new Error('No signed-in user');
    }
    return uid;
  }
}
