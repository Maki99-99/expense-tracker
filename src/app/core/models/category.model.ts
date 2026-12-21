// core/models/category.model.ts
export interface Category {
  readonly id: string;
  readonly name: string;
  readonly color: string; // '#RRGGBB'
  readonly icon: string; // one emoji
}

/** What the form produces: a category that has no id yet. */
export type CategoryInput = Omit<Category, 'id'>;