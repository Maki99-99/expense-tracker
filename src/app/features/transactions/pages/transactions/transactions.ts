import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Transaction, TransactionInput } from '../../../../core/models/transaction.model';
import { formatMillimes } from '../../../../core/utils/money';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionForm } from '../../components/transaction-form/transaction-form';
import { TransactionService } from '../../services/transaction.service';

const SAVE_ERROR = "La dépense n'a pas pu être enregistrée. Veuillez réessayer.";
const DELETE_ERROR = "La dépense n'a pas pu être supprimée. Veuillez réessayer.";

@Component({
  selector: 'app-transactions',
  imports: [DatePipe, TransactionForm],
  templateUrl: './transactions.html',
  styleUrl: './transactions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Transactions {
  private readonly transactionService = inject(TransactionService);
  private readonly categoryService = inject(CategoryService);
  private readonly form = viewChild.required(TransactionForm);

  protected readonly transactions = this.transactionService.transactions;
  protected readonly categories = this.categoryService.categories;
  protected readonly editing = signal<Transaction | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly formatAmount = formatMillimes;

  private readonly categoryNames = computed(
    () => new Map(this.categories().map((category) => [category.id, category.name])),
  );

  protected categoryName(categoryId: string): string {
    return this.categoryNames().get(categoryId) ?? 'Catégorie inconnue';
  }

  protected async save(input: TransactionInput): Promise<void> {
    this.errorMessage.set('');
    try {
      const current = this.editing();
      if (current) {
        await this.transactionService.update(current.id, input);
      } else {
        await this.transactionService.add(input);
      }
      this.editing.set(null);
      this.form().reset();
    } catch {
      this.errorMessage.set(SAVE_ERROR);
    }
  }

  protected async remove(transaction: Transaction): Promise<void> {
    if (!confirm('Supprimer cette dépense ?')) {
      return;
    }

    this.errorMessage.set('');
    try {
      await this.transactionService.remove(transaction.id);
      if (this.editing()?.id === transaction.id) {
        this.editing.set(null);
      }
    } catch {
      this.errorMessage.set(DELETE_ERROR);
    }
  }
}
