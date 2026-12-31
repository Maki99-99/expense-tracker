import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { fromDateInputValue, toDateInputValue } from '../../../../core/utils/date';
import { formatMillimes } from '../../../../core/utils/money';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../../transactions/services/transaction.service';
import { buildCsv } from '../../csv-export';
import {
  Period,
  categoryShares,
  compare,
  isValidPeriod,
  previousPeriod,
  summarize,
  transactionsInPeriod,
} from '../../report-stats';

function currentMonth(): { start: string; end: string } {
  const now = new Date();
  return {
    start: toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)),
    end: toDateInputValue(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

@Component({
  selector: 'app-reports',
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reports {
  private readonly transactions = inject(TransactionService).transactions;
  private readonly categories = inject(CategoryService).categories;

  protected readonly start = signal(currentMonth().start);
  protected readonly end = signal(currentMonth().end);
  protected readonly formatAmount = formatMillimes;

  private readonly period = computed<Period>(() => ({
    start: fromDateInputValue(this.start()),
    end: fromDateInputValue(this.end()),
  }));

  protected readonly isValid = computed(() => isValidPeriod(this.period()));

  private readonly current = computed(() =>
    transactionsInPeriod(this.transactions(), this.period()),
  );

  protected readonly summary = computed(() => summarize(this.current(), this.period()));

  protected readonly comparison = computed(() => {
    const previous = previousPeriod(this.period());
    const previousSummary = summarize(
      transactionsInPeriod(this.transactions(), previous),
      previous,
    );
    return compare(this.summary().total, previousSummary.total);
  });

  private readonly categoryById = computed(
    () => new Map(this.categories().map((category) => [category.id, category])),
  );

  protected readonly rows = computed(() =>
    categoryShares(this.current()).map((share) => {
      const category = this.categoryById().get(share.categoryId);
      return {
        ...share,
        name: category?.name ?? 'Catégorie inconnue',
        icon: category?.icon ?? '📦',
        color: category?.color ?? '#9ca3af',
      };
    }),
  );

  protected setStart(value: string): void {
    this.start.set(value);
  }

  protected setEnd(value: string): void {
    this.end.set(value);
  }

  protected exportCsv(): void {
    const names = new Map(this.categories().map((category) => [category.id, category.name]));
    // The BOM lets Excel read the accents as UTF-8.
    const blob = new Blob(['\uFEFF', buildCsv(this.current(), names)], {
      type: 'text/csv;charset=utf-8',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `depenses-${this.start()}_${this.end()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  protected print(): void {
    window.print();
  }
}
