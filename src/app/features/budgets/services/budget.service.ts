// features/budgets/services/budget.service.ts
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  QueryDocumentSnapshot,
  setDoc,
  where,
} from 'firebase/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { FIRESTORE } from '../../../core/firebase/firebase';
import { Budget, BudgetInput } from '../../../core/models/budget.model';
import { monthKey } from '../../transactions/transaction-stats';

function toBudget(snapshot: QueryDocumentSnapshot): Budget {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    month: data['month'] as string,
    categoryId: data['categoryId'] as string,
    limit: data['limit'] as number,
  };
}

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private readonly firestore = inject(FIRESTORE);
  private readonly authService = inject(AuthService);
  private readonly uid = computed(() => this.authService.user()?.uid);

  private readonly _month = signal(monthKey(new Date()));
  /** The month being viewed, as `AAAA-MM`. */
  readonly month = this._month.asReadonly();

  private readonly _budgets = signal<readonly Budget[]>([]);
  /** The budgets of the month being viewed. */
  readonly budgets = this._budgets.asReadonly();

  constructor() {
    // Follows the signed-in user and the month: listens again when either changes.
    effect((onCleanup) => {
      const uid = this.uid();
      if (!uid) {
        this._budgets.set([]);
        return;
      }

      const ofMonth = query(this.budgetsOf(uid), where('month', '==', this._month()));
      const unsubscribe = onSnapshot(ofMonth, (snapshot) =>
        this._budgets.set(snapshot.docs.map(toBudget)),
      );
      onCleanup(unsubscribe);
    });
  }

  setMonth(month: string): void {
    this._month.set(month);
  }

  /** Creates the budget, or replaces the one of the same month and category. */
  async save(input: BudgetInput): Promise<void> {
    const id = `${input.month}_${input.categoryId}`;
    await setDoc(doc(this.budgetsOf(this.requireUid()), id), input);
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.budgetsOf(this.requireUid()), id));
  }

  private budgetsOf(uid: string) {
    return collection(this.firestore, `users/${uid}/budgets`);
  }

  private requireUid(): string {
    const uid = this.uid();
    if (!uid) {
      throw new Error('No signed-in user');
    }
    return uid;
  }
}
