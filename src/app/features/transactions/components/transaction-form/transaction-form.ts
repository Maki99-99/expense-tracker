import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category } from '../../../../core/models/category.model';
import { Transaction, TransactionInput } from '../../../../core/models/transaction.model';
import { toDinars, toMillimes } from '../../../../core/utils/money';

/** Date as expected by <input type="date"> (local time, not UTC). */
function toDateInputValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** "food, rent,food" -> ['food', 'rent'] */
function parseTags(text: string): string[] {
  return [
    ...new Set(
      text
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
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
    amount: [0, [Validators.required, Validators.min(0.001)]],
    categoryId: ['', [Validators.required]],
    date: [toDateInputValue(new Date()), [Validators.required]],
    description: [''],
    tags: [''],
  });

  constructor() {
    effect(() => {
      const transaction = this.transaction();
      if (transaction) {
        this.form.reset({
          amount: toDinars(transaction.amount),
          categoryId: transaction.categoryId,
          date: toDateInputValue(transaction.date),
          description: transaction.description,
          tags: transaction.tags.join(', '),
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

    const { amount, categoryId, date, description, tags } = this.form.getRawValue();
    this.saved.emit({
      amount: toMillimes(amount),
      categoryId,
      date: new Date(`${date}T00:00:00`),
      description: description.trim(),
      tags: parseTags(tags),
    });
  }
}
