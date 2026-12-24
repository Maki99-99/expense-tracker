import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { formatMillimes, toDinars, toMillimes } from '../../../../core/utils/money';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../../transactions/services/transaction.service';
import { filterTransactions, totalsByCategory } from '../../../transactions/transaction-stats';
import { ALERT_THRESHOLD, budgetLevel, budgetPercent } from '../../budget-progress';
import { BudgetService } from '../../services/budget.service';

const SAVE_ERROR = "Le budget n'a pas pu être enregistré. Veuillez réessayer.";
const DELETE_ERROR = "Le budget n'a pas pu être supprimé. Veuillez réessayer.";

@Component({
  selector: 'app-budgets',
  imports: [ReactiveFormsModule],
  templateUrl: './budgets.html',
  styleUrl: './budgets.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Budgets {
  private readonly budgetService = inject(BudgetService);
  private readonly categoryService = inject(CategoryService);
  private readonly transactions = inject(TransactionService).transactions;

  protected readonly month = this.budgetService.month;
  protected readonly categories = this.categoryService.categories;
  protected readonly errorMessage = signal('');
  protected readonly formatAmount = formatMillimes;
  protected readonly threshold = ALERT_THRESHOLD;

  protected readonly form = inject(NonNullableFormBuilder).group({
    categoryId: ['', [Validators.required]],
    limit: [0, [Validators.required, Validators.min(0.001)]],
  });

  private readonly spentByCategory = computed(
    () =>
      new Map(
        totalsByCategory(
          filterTransactions(this.transactions(), {
            month: this.month(),
            categoryId: '',
            search: '',
          }),
        ).map(({ categoryId, total }) => [categoryId, total]),
      ),
  );

  protected readonly rows = computed(() => {
    const names = new Map(this.categories().map((category) => [category.id, category]));
    return this.budgetService
      .budgets()
      .map((budget) => {
        const category = names.get(budget.categoryId);
        const spent = this.spentByCategory().get(budget.categoryId) ?? 0;
        const percent = budgetPercent(spent, budget.limit);
        return {
          budget,
          name: category?.name ?? 'Catégorie inconnue',
          icon: category?.icon ?? '📦',
          spent,
          percent,
          barWidth: Math.min(percent, 100),
          level: budgetLevel(spent, budget.limit),
          remaining: budget.limit - spent,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  });

  protected readonly summary = computed(() => {
    const limit = this.rows().reduce((sum, row) => sum + row.budget.limit, 0);
    const spent = this.rows().reduce((sum, row) => sum + row.spent, 0);
    return { limit, spent, remaining: limit - spent };
  });

  protected setMonth(value: string): void {
    if (value) {
      this.budgetService.setMonth(value);
    }
  }

  protected edit(row: { budget: { categoryId: string; limit: number } }): void {
    this.form.setValue({
      categoryId: row.budget.categoryId,
      limit: toDinars(row.budget.limit),
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    const { categoryId, limit } = this.form.getRawValue();
    try {
      await this.budgetService.save({
        month: this.month(),
        categoryId,
        limit: toMillimes(limit),
      });
      this.form.reset();
    } catch {
      this.errorMessage.set(SAVE_ERROR);
    }
  }

  protected async remove(id: string): Promise<void> {
    if (!confirm('Supprimer ce budget ?')) {
      return;
    }

    this.errorMessage.set('');
    try {
      await this.budgetService.remove(id);
    } catch {
      this.errorMessage.set(DELETE_ERROR);
    }
  }
}
