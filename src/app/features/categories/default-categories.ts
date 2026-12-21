// features/categories/default-categories.ts
import { Category } from '../../core/models/category.model';

/** Created once for every new user (see CategoryService.ensureDefaults). Fixed ids: no duplicates. */
export const DEFAULT_CATEGORIES: readonly Category[] = [
  { id: 'food', name: 'Alimentation', color: '#16a34a', icon: '🛒', isDefault: true },
  { id: 'transport', name: 'Transport', color: '#2563eb', icon: '🚌', isDefault: true },
  { id: 'housing', name: 'Logement', color: '#7c3aed', icon: '🏠', isDefault: true },
  { id: 'leisure', name: 'Loisirs', color: '#db2777', icon: '🎬', isDefault: true },
  { id: 'health', name: 'Santé', color: '#dc2626', icon: '💊', isDefault: true },
  { id: 'other', name: 'Autre', color: '#64748b', icon: '📦', isDefault: true },
];
