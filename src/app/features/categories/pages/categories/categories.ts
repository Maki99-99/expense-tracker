import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Category, CategoryInput } from '../../../../core/models/category.model';
import { CategoryForm } from '../../components/category-form/category-form';
import { CategoryService } from '../../services/category.service';

const SAVE_ERROR = "La catégorie n'a pas pu être enregistrée. Veuillez réessayer.";
const DELETE_ERROR = "La catégorie n'a pas pu être supprimée. Veuillez réessayer.";

@Component({
  selector: 'app-categories',
  imports: [CategoryForm],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categories {
  private readonly categoryService = inject(CategoryService);
  private readonly form = viewChild.required(CategoryForm);

  protected readonly categories = this.categoryService.categories;
  protected readonly editing = signal<Category | null>(null);
  protected readonly errorMessage = signal('');

  /** Category being deleted while it is still used: the user must choose where to move its transactions. */
  protected readonly deleting = signal<Category | null>(null);
  protected readonly usedBy = signal(0);
  protected readonly replacementId = signal('');
  protected readonly replacements = computed(() =>
    this.categories().filter((category) => category.id !== this.deleting()?.id),
  );

  protected async save(input: CategoryInput): Promise<void> {
    this.errorMessage.set('');
    try {
      const current = this.editing();
      if (current) {
        await this.categoryService.update(current.id, input);
      } else {
        await this.categoryService.add(input);
      }
      this.editing.set(null);
      this.form().reset();
    } catch {
      this.errorMessage.set(SAVE_ERROR);
    }
  }

  protected async askRemove(category: Category): Promise<void> {
    this.errorMessage.set('');
    this.deleting.set(null);
    try {
      const count = await this.categoryService.countTransactions(category.id);
      if (count > 0) {
        this.usedBy.set(count);
        this.replacementId.set('');
        this.deleting.set(category);
        return;
      }
    } catch {
      this.errorMessage.set(DELETE_ERROR);
      return;
    }

    if (confirm(`Supprimer la catégorie « ${category.name} » ?`)) {
      await this.remove(category, '');
    }
  }

  protected async confirmRemove(): Promise<void> {
    const category = this.deleting();
    const replacementId = this.replacementId();
    if (category && replacementId) {
      await this.remove(category, replacementId);
    }
  }

  private async remove(category: Category, replacementId: string): Promise<void> {
    this.errorMessage.set('');
    try {
      await this.categoryService.remove(category.id, replacementId);
      this.deleting.set(null);
      if (this.editing()?.id === category.id) {
        this.editing.set(null);
      }
    } catch {
      this.errorMessage.set(DELETE_ERROR);
    }
  }
}
