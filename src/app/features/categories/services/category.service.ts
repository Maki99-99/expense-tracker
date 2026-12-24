// features/categories/services/category.service.ts
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { FIRESTORE } from '../../../core/firebase/firebase';
import { Category, CategoryInput } from '../../../core/models/category.model';
import { DEFAULT_CATEGORIES } from '../default-categories';

/** Firestore accepts at most 500 writes per batch. */
const MAX_BATCH = 500;
const FALLBACK_COLOR = '#64748b';
const FALLBACK_ICON = '📦';

function toCategory(snapshot: QueryDocumentSnapshot): Category {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    name: data['name'] as string,
    color: (data['color'] as string | undefined) ?? FALLBACK_COLOR,
    icon: (data['icon'] as string | undefined) ?? FALLBACK_ICON,
    isDefault: (data['isDefault'] as boolean | undefined) ?? false,
  };
}

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly firestore = inject(FIRESTORE);
  private readonly authService = inject(AuthService);
  private readonly uid = computed(() => this.authService.user()?.uid);

  private readonly _categories = signal<readonly Category[]>([]);
  readonly categories = this._categories.asReadonly();

  constructor() {
    // Follows the signed-in user: listens after login, stops and clears after logout.
    effect((onCleanup) => {
      const uid = this.uid();
      if (!uid) {
        this._categories.set([]);
        return;
      }

      const byName = query(collection(this.firestore, `users/${uid}/categories`), orderBy('name'));
      const unsubscribe = onSnapshot(byName, (snapshot) =>
        this._categories.set(snapshot.docs.map(toCategory)),
      );
      onCleanup(unsubscribe);
    });
  }

  async add(input: CategoryInput): Promise<void> {
    await addDoc(this.categoriesOf(this.requireUid()), { ...input, isDefault: false });
  }

  async update(id: string, input: CategoryInput): Promise<void> {
    await updateDoc(doc(this.categoriesOf(this.requireUid()), id), { ...input });
  }

  /** How many transactions use this category (asked before deleting it). */
  async countTransactions(id: string): Promise<number> {
    const used = query(this.transactionsOf(this.requireUid()), where('categoryId', '==', id));
    return (await getCountFromServer(used)).data().count;
  }

  /**
   * Deletes a category. If transactions still use it, they are first moved to `replacementId`,
   * which must be another existing category: a transaction always keeps a category.
   * The category is deleted last: if something fails, it still exists and the user can retry.
   */
  async remove(id: string, replacementId = ''): Promise<void> {
    const uid = this.requireUid();
    const used = await getDocs(query(this.transactionsOf(uid), where('categoryId', '==', id)));

    if (!used.empty && !(await this.isOtherExistingCategory(uid, id, replacementId))) {
      throw new Error('A different, existing replacement category is required');
    }

    for (let start = 0; start < used.docs.length; start += MAX_BATCH) {
      const batch = writeBatch(this.firestore);
      for (const transaction of used.docs.slice(start, start + MAX_BATCH)) {
        batch.update(transaction.ref, { categoryId: replacementId });
      }
      await batch.commit();
    }
    await deleteDoc(doc(this.categoriesOf(uid), id));
  }

  /**
   * Creates the default categories the first time a user enters the app.
   * Fixed ids avoid duplicates; the marker stops them from coming back after the user deletes them.
   */
  async ensureDefaults(): Promise<void> {
    const uid = this.requireUid();
    const userDoc = doc(this.firestore, `users/${uid}`);
    if ((await getDoc(userDoc)).data()?.['categoriesInitialised'] === true) {
      return;
    }

    const batch = writeBatch(this.firestore);
    for (const { id, ...category } of DEFAULT_CATEGORIES) {
      batch.set(doc(this.categoriesOf(uid), id), category);
    }
    batch.set(userDoc, { categoriesInitialised: true }, { merge: true });
    await batch.commit();
  }

  private async isOtherExistingCategory(
    uid: string,
    id: string,
    otherId: string,
  ): Promise<boolean> {
    return (
      otherId !== '' &&
      otherId !== id &&
      (await getDoc(doc(this.categoriesOf(uid), otherId))).exists()
    );
  }

  private categoriesOf(uid: string) {
    return collection(this.firestore, `users/${uid}/categories`);
  }

  private transactionsOf(uid: string) {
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
