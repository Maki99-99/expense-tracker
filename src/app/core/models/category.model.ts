// core/models/category.model.ts
export interface Category {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly icon: string;
  readonly isDefault: boolean;
}

/** What the category form produces. A category created by the user is never a default one. */
export type CategoryInput = Omit<Category, 'id' | 'isDefault'>;
