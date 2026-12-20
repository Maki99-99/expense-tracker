// features/categories/services/category.service.ts
// Read-only for now (list of the user's categories). Lotfi adds create/edit/delete in L4.
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { FIRESTORE } from '../../../core/firebase/firebase';
import { Category } from '../../../core/models/category.model';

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
        this._categories.set(
          snapshot.docs.map((d) => ({ id: d.id, name: d.data()['name'] as string })),
        ),
      );
      onCleanup(unsubscribe);
    });
  }
}