// features/categories/default-categories.ts
import { Category } from '../../core/models/category.model';

/** Created once for every new user (see CategoryService.ensureDefaults). Fixed ids: no duplicates. */
export const DEFAULT_CATEGORIES: readonly Category[] = [
  { id: 'food', name: 'Alimentation', color: '#16a34a', icon: '🛒' },
  { id: 'transport', name: 'Transport', color: '#2563eb', icon: '🚌' },
  { id: 'housing', name: 'Logement', color: '#7c3aed', icon: '🏠' },
  { id: 'leisure', name: 'Loisirs', color: '#db2777', icon: '🎬' },
  { id: 'health', name: 'Santé', color: '#dc2626', icon: '💊' },
  { id: 'other', name: 'Autre', color: '#64748b', icon: '📦' },
];