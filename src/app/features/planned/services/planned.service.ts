// features/planned/services/planned.service.ts
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { FIRESTORE } from '../../../core/firebase/firebase';
import {
  Planned,
  PlannedInput,
  PlannedRecurrence,
  PlannedStatus,
} from '../../../core/models/planned.model';
import { nextMonth } from '../planned-dates';

function toPlanned(snapshot: QueryDocumentSnapshot): Planned {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    label: data['label'] as string,
    amount: data['amount'] as number,
    dueDate: (data['dueDate'] as Timestamp).toDate(),
    categoryId: data['categoryId'] as string,
    recurrence: data['recurrence'] as PlannedRecurrence,
    status: data['status'] as PlannedStatus,
  };
}

@Injectable({ providedIn: 'root' })
export class PlannedService {
  private readonly firestore = inject(FIRESTORE);
  private readonly authService = inject(AuthService);
  private readonly uid = computed(() => this.authService.user()?.uid);

  private readonly _planned = signal<readonly Planned[]>([]);
  /** All planned expenses, the nearest due date first. */
  readonly planned = this._planned.asReadonly();

  constructor() {
    // Follows the signed-in user: listens after login, stops and clears after logout.
    effect((onCleanup) => {
      const uid = this.uid();
      if (!uid) {
        this._planned.set([]);
        return;
      }

      const byDueDate = query(this.plannedOf(uid), orderBy('dueDate'));
      const unsubscribe = onSnapshot(byDueDate, (snapshot) =>
        this._planned.set(snapshot.docs.map(toPlanned)),
      );
      onCleanup(unsubscribe);
    });
  }

  async add(input: PlannedInput): Promise<void> {
    await addDoc(this.plannedOf(this.requireUid()), { ...input, status: 'planned' });
  }

  async update(id: string, input: PlannedInput): Promise<void> {
    await updateDoc(doc(this.plannedOf(this.requireUid()), id), { ...input });
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.plannedOf(this.requireUid()), id));
  }

  /**
   * Marks the expense as paid and creates the matching transaction (dated on the due date).
   * A monthly expense also gets its next occurrence. All writes succeed or fail together.
   */
  async markAsPaid(planned: Planned): Promise<void> {
    const uid = this.requireUid();
    const batch = writeBatch(this.firestore);

    batch.set(doc(collection(this.firestore, `users/${uid}/transactions`)), {
      amount: planned.amount,
      date: planned.dueDate,
      categoryId: planned.categoryId,
      description: planned.label,
      tags: [],
      source: 'planned',
      createdAt: new Date(),
    });
    batch.update(doc(this.plannedOf(uid), planned.id), { status: 'paid' });

    if (planned.recurrence === 'monthly') {
      batch.set(doc(this.plannedOf(uid)), {
        label: planned.label,
        amount: planned.amount,
        dueDate: nextMonth(planned.dueDate),
        categoryId: planned.categoryId,
        recurrence: planned.recurrence,
        status: 'planned',
      });
    }

    await batch.commit();
  }

  private plannedOf(uid: string) {
    return collection(this.firestore, `users/${uid}/planned`);
  }

  private requireUid(): string {
    const uid = this.uid();
    if (!uid) {
      throw new Error('No signed-in user');
    }
    return uid;
  }
}
