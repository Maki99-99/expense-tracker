import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category, CategoryInput } from '../../../../core/models/category.model';

const ICONS = ['🛒', '🚌', '🏠', '🎬', '💊', '📦', '💡', '📚', '🎁', '☕', '🚗', '👕'];

@Component({
  selector: 'app-category-form',
  imports: [ReactiveFormsModule],
  templateUrl: './category-form.html',
  styleUrl: './category-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryForm {
  /** The category being edited, or null to add a new one. */
  readonly category = input<Category | null>(null);

  readonly saved = output<CategoryInput>();
  readonly cancelled = output<void>();

  protected readonly icons = ICONS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(40), Validators.pattern(/\S/)]],
    icon: [ICONS[0], [Validators.required]],
    color: ['#2563eb', [Validators.required]],
  });

  constructor() {
    effect(() => {
      const category = this.category();
      if (category) {
        this.form.reset({ name: category.name, icon: category.icon, color: category.color });
      } else {
        this.reset();
      }
    });
  }

  /** Empties the form (the page calls it after a successful add). */
  reset(): void {
    this.form.reset();
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, icon, color } = this.form.getRawValue();
    this.saved.emit({ name: name.trim(), icon, color });
  }
}