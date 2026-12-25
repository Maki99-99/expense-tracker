import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Planned, PlannedInput, PlannedRecurrence } from '../../../../core/models/planned.model';
import { fromDateInputValue, toDateInputValue } from '../../../../core/utils/date';
import { formatMillimes, toDinars, toMillimes } from '../../../../core/utils/money';
import { CategoryService } from '../../../categories/services/category.service';
import { monthKey } from '../../../transactions/transaction-stats';
import { isOverdue } from '../../planned-dates';
import { PlannedService } from '../../services/planned.service';

const SAVE_ERROR = "La dépense prévue n'a pas pu être enregistrée. Veuillez réessayer.";
const PAY_ERROR = "La dépense prévue n'a pas pu être marquée comme payée. Veuillez réessayer.";
const DELETE_ERROR = "La dépense prévue n'a pas pu être supprimée. Veuillez réessayer.";
const PAID_SHOWN = 10;

@Component({
  selector: 'app-planned-expenses',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './planned-expenses.html',
  styleUrl: './planned-expenses.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannedExpenses {
  private readonly plannedService = inject(PlannedService);
  private readonly categoryService = inject(CategoryService);

  protected readonly categories = this.categoryService.categories;
  protected readonly editing = signal<Planned | null>(null);
  /** Id of the expense being marked as paid: its button is disabled until the write ends. */
  protected readonly paying = signal('');
  protected readonly errorMessage = signal('');
  protected readonly formatAmount = formatMillimes;
  protected readonly isOverdue = isOverdue;

  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(80)]],
    amount: [0, [Validators.required, Validators.min(0.001)]],
    dueDate: [toDateInputValue(new Date()), [Validators.required]],
    categoryId: ['', [Validators.required]],
    recurrence: ['none' as PlannedRecurrence],
  });

  protected readonly upcoming = computed(() =>
    this.plannedService.planned().filter((item) => item.status === 'planned'),
  );
  protected readonly paid = computed(() =>
    this.plannedService
      .planned()
      .filter((item) => item.status === 'paid')
      .slice(-PAID_SHOWN)
      .reverse(),
  );

  /** Still to pay this month: the planned part of the month's forecast. */
  protected readonly forecast = computed(() => {
    const thisMonth = monthKey(new Date());
    return this.upcoming()
      .filter((item) => monthKey(item.dueDate) === thisMonth)
      .reduce((total, item) => total + item.amount, 0);
  });

  private readonly categoryNames = computed(
    () => new Map(this.categories().map((category) => [category.id, category.name])),
  );

  protected categoryName(categoryId: string): string {
    return this.categoryNames().get(categoryId) ?? 'Catégorie inconnue';
  }

  protected edit(item: Planned): void {
    this.editing.set(item);
    this.form.setValue({
      label: item.label,
      amount: toDinars(item.amount),
      dueDate: toDateInputValue(item.dueDate),
      categoryId: item.categoryId,
      recurrence: item.recurrence,
    });
  }

  protected cancelEdit(): void {
    this.editing.set(null);
    this.form.reset();
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    const { label, amount, dueDate, categoryId, recurrence } = this.form.getRawValue();
    const input: PlannedInput = {
      label: label.trim(),
      amount: toMillimes(amount),
      dueDate: fromDateInputValue(dueDate),
      categoryId,
      recurrence,
    };

    try {
      const current = this.editing();
      if (current) {
        await this.plannedService.update(current.id, input);
      } else {
        await this.plannedService.add(input);
      }
      this.cancelEdit();
    } catch {
      this.errorMessage.set(SAVE_ERROR);
    }
  }

  protected async pay(item: Planned): Promise<void> {
    this.errorMessage.set('');
    this.paying.set(item.id);
    try {
      await this.plannedService.markAsPaid(item);
    } catch {
      this.errorMessage.set(PAY_ERROR);
    } finally {
      this.paying.set('');
    }
  }

  protected async remove(item: Planned): Promise<void> {
    if (!confirm('Supprimer cette dépense prévue ?')) {
      return;
    }

    this.errorMessage.set('');
    try {
      await this.plannedService.remove(item.id);
      if (this.editing()?.id === item.id) {
        this.cancelEdit();
      }
    } catch {
      this.errorMessage.set(DELETE_ERROR);
    }
  }
}
