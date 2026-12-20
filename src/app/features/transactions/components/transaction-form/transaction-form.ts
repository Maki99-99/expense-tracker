import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category } from '../../../../core/models/category.model';
import {
  Transaction,
  TransactionInput,
  TransactionType,
} from '../../../../core/models/transaction.model';
import { toDinars, toMillimes } from '../../../../core/utils/money';

/** Date as expected by <input type="date"> (local time, not UTC). */
function toDateInputValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-transaction-form',
  imports: [ReactiveFormsModule],
  templateUrl: './transaction-form.html',
  styleUrl: './transaction-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionForm {
  readonly categories = input.required<readonly Category[]>();
  /** The transaction being edited, or null to add a new one. */
  readonly transaction = input<Transaction | null>(null);

  readonly saved = output<TransactionInput>();
  readonly cancelled = output<void>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    type: ['expense' as TransactionType, [Validators.required]],
    amount: [0, [Validators.required, Validators.min(0.001)]],
    categoryId: [''],
    date: [toDateInputValue(new Date()), [Validators.required]],
    note: [''],
  });

  constructor() {
    effect(() => {
      const transaction = this.transaction();
      if (transaction) {
        this.form.reset({
          type: transaction.type,
          amount: toDinars(transaction.amount),
          categoryId: transaction.categoryId,
          date: toDateInputValue(transaction.date),
          note: transaction.note,
        });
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

    const { type, amount, categoryId, date, note } = this.form.getRawValue();
    this.saved.emit({
      type,
      amount: toMillimes(amount),
      categoryId,
      date: new Date(`${date}T00:00:00`),
      note: note.trim(),
    });
  }
}