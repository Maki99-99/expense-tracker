import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { formatMillimes } from '../../../../core/utils/money';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../../transactions/services/transaction.service';
import {
  filterTransactions, monthKey, monthlyTotals, sumAmounts, totalsByCategory,
} from '../../../transactions/transaction-stats';

@Component({
  selector: 'app-dashboard',
  template: `
    <h1>Tableau de bord</h1>
    <label>
      Mois
      <input #input type="month" [value]="month()" (input)="setMonth(input.value)" />
    </label>
    <p class="total">{{ format(total()) }}</p>
    <p>{{ expenses().length }} dépense(s) ce mois</p>

    <h2>Par catégorie</h2>
    @for (row of byCategory(); track row.id) {
      <div class="row">
        <span>{{ row.icon }} {{ row.name }}</span>
        <span class="track">
          <span class="bar" [style.width.%]="row.percent" [style.background]="row.color"></span>
        </span>
        <strong>{{ format(row.total) }}</strong>
      </div>
    } @empty {
      <p>Aucune dépense pour ce mois.</p>
    }

    <h2>Six derniers mois</h2>
    @for (row of history(); track row.month) {
      <div class="row">
        <span>{{ row.label }}</span>
        <span class="track"><span class="bar" [style.width.%]="row.percent"></span></span>
        <strong>{{ format(row.total) }}</strong>
      </div>
    }
  `,
  styles: `
    .total { margin: 1rem 0 0; font-size: 2rem; font-weight: 700; }
    .row {
      display: grid;
      grid-template-columns: minmax(6rem, 10rem) 1fr auto;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.5rem;
    }
    .track { height: 0.8rem; background: #e8ebf2; }
    .bar { display: block; height: 100%; background: #2563eb; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly transactions = inject(TransactionService).transactions;
  private readonly categories = inject(CategoryService).categories;

  protected readonly format = formatMillimes;
  protected readonly month = signal(monthKey(new Date()));
  protected readonly expenses = computed(() =>
    filterTransactions(this.transactions(), { month: this.month(), categoryId: '', search: '' }),
  );
  protected readonly total = computed(() => sumAmounts(this.expenses()));

  protected readonly byCategory = computed(() => {
    const rows = totalsByCategory(this.expenses());
    const max = rows[0]?.total || 1;
    return rows.map(({ categoryId, total }) => {
      const category = this.categories().find((c) => c.id === categoryId);
      return {
        id: categoryId,
        name: category?.name ?? 'Catégorie inconnue',
        icon: category?.icon ?? '📦',
        color: category?.color ?? '#64748b',
        total,
        percent: (total / max) * 100,
      };
    });
  });

  protected readonly history = computed(() => {
    const rows = monthlyTotals(this.transactions(), this.month());
    const max = Math.max(1, ...rows.map((r) => r.total));
    return rows.map((r) => ({
      ...r,
      label: new Date(`${r.month}-01T00:00`).toLocaleDateString('fr-FR', {
        month: 'short',
        year: 'numeric',
      }),
      percent: (r.total / max) * 100,
    }));
  });

  protected setMonth(value: string): void {
    this.month.set(value || monthKey(new Date()));
  }
}